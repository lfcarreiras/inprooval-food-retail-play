import { POSTOS_OPTIONS } from "@/data/catalog";
import { SupermarketPlayApp } from "@/components/SupermarketPlayApp";
import { PostoId } from "@/types/lean-lab";

interface EventCodePageProps {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ posto?: string }>;
}

export default async function EventCodePage({ params, searchParams }: EventCodePageProps) {
  const { code } = await params;
  const { posto } = await searchParams;
  const decodedCode = decodeURIComponent(code || "").toUpperCase().trim();
  const validPosto = POSTOS_OPTIONS.some((o) => o.value === posto && o.value !== "facilitador")
    ? (posto as PostoId)
    : undefined;

  return <SupermarketPlayApp initialEventCode={decodedCode} initialPosto={validPosto} />;
}
