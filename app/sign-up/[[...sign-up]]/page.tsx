import { SignUp } from "@clerk/nextjs";
import { AuthFrame } from "@/components/layout/auth-frame";

export default function SignUpPage() {
  return (
    <AuthFrame
      eyebrow="Membership"
      title={
        <>
          Begin an archive of your <em>taste</em>.
        </>
      }
    >
      <SignUp />
    </AuthFrame>
  );
}
