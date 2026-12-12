import { notFound } from "next/navigation";
import { SupermarketPlayApp } from "@/components/SupermarketPlayApp";

interface SecretEntryPageProps {
  params: Promise<{ token: string }>;
}

const VALID_TOKEN = process.env.NEXT_PUBLIC_APP_ACCESS_KEY || "8f3k9m2p7q4w6n1x5v8z3c7b9r2t4y6j";

export default async function SecretEntryPage({ params }: SecretEntryPageProps) {
  const { token } = await params;
  if (token !== VALID_TOKEN) {
    notFound();
  }
  return <SupermarketPlayApp />;
}
