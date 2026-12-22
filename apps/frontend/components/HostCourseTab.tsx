"use client";

import type { PubLocation, RouteHole } from "@/lib/types";
import dynamic from "next/dynamic";
import { RouteMapCard } from "./RouteMapCard";
import { EmptyState } from "./ui/EmptyState";

const CourseEditor = dynamic(
  () => import("./CourseEditor").then((module) => module.CourseEditor),
  {
    loading: () => <p role="status">Loading course editor…</p>,
  },
);

interface HostCourseTabProps {
  hidden?: boolean;
  pubs: PubLocation[];
  course: RouteHole[];
  onSaveCourse: (holes: RouteHole[]) => Promise<void>;
}

/**
 * Course setup: the pub route, the drinks assigned per track, and the shared par -
 * previously three separate destinations a host had to hunt for.
 */
export function HostCourseTab({
  hidden,
  pubs,
  course,
  onSaveCourse,
}: HostCourseTabProps) {
  return (
    <div className="min-w-0" hidden={hidden}>
      <div className="host-grid grid min-h-0 min-w-0 flex-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <RouteMapCard pubs={pubs} />

        {course.length === 0 ? (
          <EmptyState
            icon="🍺"
            description="Course unavailable — reload to try again"
          />
        ) : (
          <div className="min-w-0 space-y-4">
            <CourseEditor holes={course} onSave={onSaveCourse} />
          </div>
        )}
      </div>
    </div>
  );
}
