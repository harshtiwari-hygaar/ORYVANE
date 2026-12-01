import { buildPolicyMetadata, PolicyPageRenderer } from "@/components/PolicyPageRenderer";

const PATH = "/faq.html";
export async function generateMetadata() {
  return buildPolicyMetadata(PATH);
}
export default function Page() {
  return <PolicyPageRenderer path={PATH} />;
}
