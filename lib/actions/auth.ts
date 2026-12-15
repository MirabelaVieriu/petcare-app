"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { UserAccessor } from "@/lib/accessors/UserAccessor";
import { scope } from "@/lib/di/container";
import { createSession, destroySession } from "@/lib/auth/session";
import { CachePrefix } from "@/lib/cache/CacheKeys";
//import { api } from "@/lib/di/container";

export type AuthState = { error?: string } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const authLog = () => scope().resolve("logger").child({ service: "Auth" });

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const email = str(formData, "email").toLowerCase();
    const password = String(formData.get("password") ?? "");
    const isAdmin = formData.get("role") === "admin";
    const role = isAdmin ? "ADMIN" : "USER";

    const account = isAdmin
     /* ? await api("accountAccessor").getAdminForLogin(email)
        : await api("userAccessor").getForLogin(email);
    if (!account || !account.passwordHash || !(await bcrypt.compare(password, account.passwordHash))) {
        return { error: "Email sau parolă incorecte." };
    }

    await createSession({ id: account.id, role: isAdmin ? "ADMIN" : "USER" });
    redirect(isAdmin ? "/admin" : "/user");*/
        ? await prisma.admin.findUnique({ where: { email } })
        : await UserAccessor.getForLogin(email);

    const disabled = account && ("deactivatedAt" in account ? account.deactivatedAt : account.deletedAt);

    if (!account || disabled || !account.passwordHash || !(await bcrypt.compare(password, account.passwordHash))) {
        authLog().warn("Login failed", { role });
        return { error: "Email sau parolă incorecte." };
    }

    await createSession({ id: account.id, role });
    authLog().info("Login succeeded", { id: account.id, role });
    redirect(isAdmin ? "/admin" : "/user");

}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const firstName = str(formData, "firstName");
    const lastName = str(formData, "lastName");
    const phone = str(formData, "phone");
    const email = str(formData, "email").toLowerCase();
    const vetRaw = str(formData, "vetId");
    const password = String(formData.get("password") ?? "");
    const confirm = String(formData.get("confirm") ?? "");
    
    if (!firstName || !lastName || !email) return { error: "Completează prenumele, numele și emailul." };
    if (phone && !/^\+?[0-9 ().-]{7,20}$/.test(phone)) return { error: "Număr de telefon invalid." };
    if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Email invalid." };
    if (password.length < 8) return { error: "Parola trebuie să aibă minim 8 caractere." };
    if (password !== confirm) return { error: "Parolele nu coincid." };
    let vetId: number | undefined;
    if (vetRaw) {
        const parsed = Number(vetRaw);
        const vet = Number.isInteger(parsed)
           // ? await api("accountAccessor").getAdminId(parsed)
            ? await prisma.admin.findFirst({ where: { id: parsed, deactivatedAt: null }, select: { id: true } })
            : null;
        if (!vet) return { error: "Veterinar invalid." };
        vetId = vet.id;
    } else //if ((await api("accountAccessor").countAdmins()) > 0)
    if ((await prisma.admin.count({ where: { deactivatedAt: null } })) > 0)  {
        return { error: "Alege veterinarul." };
    }


    const [existingUser, existingAdmin] = await Promise.all([
       // api("userAccessor").getByEmail(email),
        //api("accountAccessor").getAdminIdByEmail(email),
        UserAccessor.getByEmail(email),
        prisma.admin.findUnique({ where: { email } }),
    ]);
   // if (existingUser || existingAdmin) return { error: "Există deja un cont cu acest email." };
    if (existingUser || existingAdmin) {
        authLog().warn("Registration rejected: email already in use");
        return { error: "Există deja un cont cu acest email." };
    }
   // const user = await api("userAccessor").create({
    const user = await UserAccessor.create({
        firstName,
        lastName,
        phone,
        email,
        vetId,
        passwordHash: await bcrypt.hash(password, 10),
    });

   /* await createSession({ id: user.id, role: "USER" });
    redirect("/user");*/
    const cache = scope().resolve("cache");
    cache.removeByPattern(CachePrefix.clients);
    cache.removeByPattern(CachePrefix.appointments);
    cache.removeByPattern(CachePrefix.adminDashboards);
    authLog().info("User registered", { id: user.id });

    await createSession({ id: user.id, role: "USER" });
    redirect("/user");
}

export async function logoutAction() {
    await destroySession();
    redirect("/");
}