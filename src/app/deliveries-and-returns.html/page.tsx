import { buildPolicyMetadata, PolicyPageRenderer } from "@/components/PolicyPageRenderer";

const PATH = "/deliveries-and-returns.html";
export async function generateMetadata() {
  return buildPolicyMetadata(PATH);
}
export default function Page() {
  return <PolicyPageRenderer path={PATH} />;
}
