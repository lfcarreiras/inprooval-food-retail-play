import { notFound } from "next/navigation";
import { SupermarketPlayApp } from "@/components/SupermarketPlayApp";

interface SecretEntryPageProps {
  params: Promise<{ token: string }>;
}

const VALID_TOKEN = process.env.NEXT_PUBLIC_APP_ACCESS_KEY || "ypengwhmmdf2df85dgcdxdu74avhwx9m";

export default async function SecretEntryPage({ params }: SecretEntryPageProps) {
  const { token } = await params;
  if (token !== VALID_TOKEN) {
    notFound();
  }
  return <SupermarketPlayApp />;
}
