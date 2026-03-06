import { notFound } from "next/navigation";

import { RoomClient } from "@/components/room/room-client";
import { getRequiredSession } from "@/lib/server/get-required-session";
import { getProjectSnapshot } from "@/lib/server/project-snapshot";

export default async function ProjectRoomPage({ params }: { params: Promise<{ projectId: string }> }) {
  const session = await getRequiredSession();
  const { projectId } = await params;
  const snapshot = await getProjectSnapshot(projectId);

  if (!snapshot) {
    notFound();
  }

  return (
    <RoomClient
      currentUserEmail={session.user.email}
      initialSnapshot={JSON.parse(JSON.stringify(snapshot))}
      projectSlug={projectId}
    />
  );
}

