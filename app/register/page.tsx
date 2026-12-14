import { redirectIfLoggedIn } from "@/lib/auth/guards";
import AuthForm from "@/components/auth/AuthForm";
import LoginArt from "@/components/auth/LoginArt";
import { nunito } from "@/lib/fonts";
import { api } from "@/lib/di/container";

export default async function RegisterPage() {
  await redirectIfLoggedIn();
    const { vets } = await api("accountAccessor").getLoginOptions();

  return (
    <div className={`loginPage ${nunito.className}`}>
      <LoginArt />
      <section className="loginPanel">
        <AuthForm mode="register" role="user" vets={vets} />
      </section>
    </div>
  );
}
