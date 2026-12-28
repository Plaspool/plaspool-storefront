import { PrintRequestsPage, printRequestMetadata } from "@plaspool/shop";

export default PrintRequestsPage;
export const generateMetadata = printRequestMetadata;
export const revalidate = 300;
