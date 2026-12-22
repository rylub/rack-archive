import { SignIn } from "@clerk/nextjs";
import { AuthFrame } from "@/components/layout/auth-frame";

export default function SignInPage() {
  return (
    <AuthFrame
      eyebrow="Welcome back"
      title={
        <>
          Return to your <em>archive</em>.
        </>
      }
    >
      <SignIn />
    </AuthFrame>
  );
}
