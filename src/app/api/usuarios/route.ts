
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();

    // Verifica quem está tentando criar o usuário
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options);
              });
            } catch {
              // Cookies podem não ser alteráveis neste contexto.
            }
          },
        },
      }
    );

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Você precisa estar logado." },
        { status: 401 }
      );
    }

    // Cliente administrativo: usado somente no servidor
    const adminSupabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Confere se o usuário é administrador ativo da Sede
    const { data: perfil, error: perfilError } =
      await adminSupabase
        .from("igreja_usuarios")
        .select("papel, ativo, nivel_acesso")
        .eq("user_id", authData.user.id)
        .single();

console.log("USUÁRIO AUTENTICADO:", authData.user.email);
console.log("ID AUTENTICADO:", authData.user.id);
console.log("PERFIL ENCONTRADO:", perfil);
console.log("ERRO DO PERFIL:", perfilError);

    if (
      perfilError ||
      !perfil ||
      perfil.ativo !== true ||
      perfil.papel !== "admin" ||
      perfil.nivel_acesso !== "sede"
    ) {
      return NextResponse.json(
        { error: "Somente o administrador da Sede pode criar usuários." },
        { status: 403 }
      );
    }

console.log("USUÁRIO AUTENTICADO:", authData.user.email);
console.log("PERFIL ENCONTRADO:", perfil);
console.log("ERRO DO PERFIL:", perfilError);

    const body = await request.json();

    const nome = String(body.nome || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const senha = String(body.senha || "");
    const congregacao_id = String(body.congregacao_id || "");

    if (!nome || !email || !senha || !congregacao_id) {
      return NextResponse.json(
        { error: "Preencha todos os campos." },
        { status: 400 }
      );
    }

    if (senha.length < 8) {
      return NextResponse.json(
        { error: "A senha precisa ter pelo menos 8 caracteres." },
        { status: 400 }
      );
    }

    // Confere se a congregação existe e está ativa
    const { data: congregacao, error: congregacaoError } =
      await adminSupabase
        .from("igreja_congregacoes")
        .select("id")
        .eq("id", congregacao_id)
        .eq("ativo", true)
        .single();

    if (congregacaoError || !congregacao) {
      return NextResponse.json(
        { error: "Congregação não encontrada ou inativa." },
        { status: 400 }
      );
    }

    // Cria a conta de acesso no Supabase Auth
    const { data: userData, error: createError } =
      await adminSupabase.auth.admin.createUser({
        email,
        password: senha,
        email_confirm: true,
        user_metadata: { nome },
      });

    if (createError || !userData.user) {
      return NextResponse.json(
        { error: createError?.message || "Não foi possível criar a conta." },
        { status: 400 }
      );
    }

    // Vincula o usuário à congregação
    const { error: insertError } = await adminSupabase
      .from("igreja_usuarios")
      .insert({
        user_id: userData.user.id,
        nome,
        papel: "secretaria",
        ativo: true,
        congregacao_id,
        nivel_acesso: "local",
      });

    if (insertError) {
      // Se o perfil não for criado, remove a conta criada
      await adminSupabase.auth.admin.deleteUser(userData.user.id);

      return NextResponse.json(
        { error: insertError.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Secretário cadastrado com sucesso!",
    });
  } catch (error) {
    console.error("Erro ao criar usuário:", error);

    return NextResponse.json(
      { error: "Erro interno ao cadastrar usuário." },
      { status: 500 }
    );
  }
}
