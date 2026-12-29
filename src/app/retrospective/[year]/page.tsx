import { notFound } from "next/navigation";
import { AnnualRetrospective } from "@/components/stats/annual-retrospective";

type PageProps = { params: Promise<{ year: string }> };

export default async function RetrospectivePage({ params }: PageProps) {
  const { year: rawYear } = await params;
  const year = Number(rawYear);

  if (
    !/^\d{4}$/.test(rawYear) ||
    !Number.isInteger(year) ||
    year < 1900 ||
    year > 2200
  ) {
    notFound();
  }

  return <AnnualRetrospective year={year} />;
}
