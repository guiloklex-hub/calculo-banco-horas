import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { LoginForm } from "./_login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
    const config = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });
    if (!config?.senhaHash) {
        redirect("/setup");
    }
    return (
        <div className="flex min-h-dvh items-center justify-center p-4">
            <LoginForm />
        </div>
    );
}
