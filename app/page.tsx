import { CtaBand } from "@/components/landing/CtaBand";
import { Features } from "@/components/landing/Features";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { PayoutsTicker } from "@/components/landing/PayoutsTicker";

export default function Home() {
  return (
    <>
      <Hero />
      <PayoutsTicker />
      <Features />
      <HowItWorks />
      <CtaBand />
    </>
  );
}
