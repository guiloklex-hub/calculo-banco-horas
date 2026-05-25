import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SetupForm } from "./_setup-form";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
    const config = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });
    if (config?.senhaHash) {
        redirect("/login");
    }
    return (
        <div className="flex min-h-dvh items-center justify-center p-4">
            <SetupForm />
        </div>
    );
}
