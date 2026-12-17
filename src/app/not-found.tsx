"use client";

import Link from "next/link";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/shared/ui-kit";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <EmptyState
        icon={Compass}
        title="Page not found (404)"
        description="The requested CIP portal page does not exist or has moved. Return to your Dashboard to continue."
        action={
          <Link
            href="/"
            className="fy-primary inline-flex h-11 items-center rounded-full px-6 text-sm font-semibold"
          >
            Back to Dashboard
          </Link>
        }
      />
    </div>
  );
}
