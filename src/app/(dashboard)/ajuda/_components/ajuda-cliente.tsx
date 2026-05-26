"use client";

import { BookMarked, Compass, FlaskConical, LayoutGrid, MessageCircleQuestion } from "lucide-react";
import { useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BuscaGlobal } from "./busca-global";
import type { SecaoAjuda } from "./conteudo";
import { Faq } from "./faq";
import { Glossario } from "./glossario";
import { GridFuncionalidades } from "./grid-funcionalidades";
import { HeroAjuda } from "./hero-ajuda";
import { LaboratorioCalculo } from "./laboratorio-calculo";
import { TourGuiado } from "./tour-guiado";

export function AjudaCliente() {
    const [busca, setBusca] = useState("");
    const [tab, setTab] = useState<SecaoAjuda>("tour");
    const [termoGlossarioAberto, setTermoGlossarioAberto] = useState<string | null>(null);
    const inputBuscaRef = useRef<HTMLInputElement>(null);

    function focarBusca() {
        inputBuscaRef.current?.focus();
        inputBuscaRef.current?.select();
    }

    function irParaGlossario(id: string) {
        setTermoGlossarioAberto(id);
        setTab("glossario");
    }

    function iniciarTour() {
        setTab("tour");
        document.getElementById("ajuda-conteudo")?.scrollIntoView({ behavior: "smooth" });
    }

    return (
        <div className="space-y-6">
            <HeroAjuda onIniciarTour={iniciarTour} onFocarBusca={focarBusca} />

            <BuscaGlobal valor={busca} onChange={setBusca} inputRef={inputBuscaRef} />

            <div id="ajuda-conteudo">
                <Tabs value={tab} onValueChange={(v) => setTab(v as SecaoAjuda)}>
                    <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-[var(--color-muted)] p-1 sm:inline-flex sm:h-10 sm:w-auto sm:flex-nowrap">
                        <TabsTrigger value="tour" className="gap-1.5">
                            <Compass className="h-3.5 w-3.5" />
                            <span>Tour</span>
                        </TabsTrigger>
                        <TabsTrigger value="funcionalidades" className="gap-1.5">
                            <LayoutGrid className="h-3.5 w-3.5" />
                            <span>Funções</span>
                        </TabsTrigger>
                        <TabsTrigger value="laboratorio" className="gap-1.5">
                            <FlaskConical className="h-3.5 w-3.5" />
                            <span>Laboratório</span>
                        </TabsTrigger>
                        <TabsTrigger value="glossario" className="gap-1.5">
                            <BookMarked className="h-3.5 w-3.5" />
                            <span>Glossário</span>
                        </TabsTrigger>
                        <TabsTrigger value="faq" className="gap-1.5">
                            <MessageCircleQuestion className="h-3.5 w-3.5" />
                            <span>FAQ</span>
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="tour">
                        <TourGuiado />
                    </TabsContent>

                    <TabsContent value="funcionalidades">
                        <GridFuncionalidades busca={busca} onIrParaGlossario={irParaGlossario} />
                    </TabsContent>

                    <TabsContent value="laboratorio">
                        <LaboratorioCalculo />
                    </TabsContent>

                    <TabsContent value="glossario">
                        <Glossario
                            busca={busca}
                            idAberto={termoGlossarioAberto}
                            onConsumirAbertura={() => setTermoGlossarioAberto(null)}
                        />
                    </TabsContent>

                    <TabsContent value="faq">
                        <Faq busca={busca} />
                    </TabsContent>
                </Tabs>
            </div>

            <p className="text-center text-xs text-[var(--color-muted-foreground)]">
                Não achou o que procurava? A documentação técnica completa está no{" "}
                <code className="rounded bg-[var(--color-muted)] px-1 py-0.5">AGENT.md</code> e no{" "}
                <code className="rounded bg-[var(--color-muted)] px-1 py-0.5">README.md</code> do
                projeto.
            </p>
        </div>
    );
}
