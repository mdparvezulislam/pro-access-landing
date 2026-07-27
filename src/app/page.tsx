import { getLandingData } from "@/app/_data/landing";
import HomePageClient from "@/app/HomePageClient";

export const revalidate = 300;

export default async function Home() {
  const data = await getLandingData();
  return <HomePageClient data={data} />;
}