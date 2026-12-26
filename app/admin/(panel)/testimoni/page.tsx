import { listAllReviewsAdmin } from "@/server/queries/reviews";
import { ReviewTable } from "@/components/admin/review-table";

export default async function AdminTestimoniPage() {
  const reviews = await listAllReviewsAdmin(200);
  return <ReviewTable reviews={reviews} />;
}
