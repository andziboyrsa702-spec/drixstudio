import { AcceptInvitationClient } from "./accept-client";

type Props = { searchParams: Promise<{ token?: string }> };

export default async function AcceptTeamInvitationPage({ searchParams }: Props) {
  const { token } = await searchParams;
  return <AcceptInvitationClient token={token ?? ""} />;
}
