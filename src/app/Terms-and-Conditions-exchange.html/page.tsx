import { buildPolicyMetadata, PolicyPageRenderer } from "@/components/PolicyPageRenderer";

const PATH = "/Terms-and-Conditions-exchange.html";
export async function generateMetadata() {
  return buildPolicyMetadata(PATH);
}
export default function Page() {
  return <PolicyPageRenderer path={PATH} />;
}
