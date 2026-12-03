import CheckForm from "@/components/CheckForm";
import DemoExamples from "@/components/DemoExamples";
import PhoneQR from "@/components/PhoneQR";
import QuickExamples from "@/components/QuickExamples";
import { HomeIntro, Legend } from "@/components/HomeIntro";
import { DEMO } from "@/lib/demo";

export default function Home() {
  return (
    <div className="stack">
      <HomeIntro />
      {DEMO ? <DemoExamples /> : <CheckForm />}
      {!DEMO && <QuickExamples />}
      <Legend />
      {DEMO && <PhoneQR />}
    </div>
  );
}
