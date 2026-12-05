import { oauthLoginAction } from "@/app/actions/auth";

interface OAuthButtonsProps {
  providers: { id: string; name: string }[];
  callbackUrl?: string;
}

// "Continue with GitHub / Google" buttons. Each one is a tiny form that posts
// to the oauthLoginAction Server Action. Hidden when no OAuth keys are set.
export default function OAuthButtons({ providers, callbackUrl }: OAuthButtonsProps) {
  if (providers.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="my-2 flex items-center gap-3 text-xs uppercase text-stone-400">
        <span className="h-px flex-1 bg-amber-100" /> or <span className="h-px flex-1 bg-amber-100" />
      </div>
      {providers.map((provider) => (
        <form key={provider.id} action={oauthLoginAction}>
          <input type="hidden" name="provider" value={provider.id} />
          <input type="hidden" name="callbackUrl" value={callbackUrl ?? ""} />
          <button
            type="submit"
            className="w-full rounded-lg border border-stone-300 bg-white px-5 py-2.5 font-semibold text-stone-700 hover:bg-stone-50"
          >
            Continue with {provider.name}
          </button>
        </form>
      ))}
    </div>
  );
}
