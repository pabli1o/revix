import { getAuthedUser } from "@/lib/supabase/auth";
import { getSubscriptionInfo } from "@/lib/subscription/gate";
import { CreationFlow } from "@/components/fiches/new/creation-flow";

export default async function NewFichePage(props: PageProps<"/fiches/new">) {
  const searchParams = await props.searchParams;
  const user = await getAuthedUser();

  const subscription = await getSubscriptionInfo(user?.id);

  return (
    <CreationFlow
      isSubscribed={subscription.isActive}
      isAuthenticated={Boolean(user)}
      resumeFromDraft={searchParams.resume === "1"}
      // Known upfront for an authenticated non-subscriber, so the
      // "abonne-toi pour générer une fiche" message shows immediately
      // instead of only after a pointless round trip to
      // /api/fiches/generate (which enforces the same block server-side
      // regardless — see that route).
      initialSubscriptionRequired={Boolean(user) && !subscription.isActive}
    />
  );
}
