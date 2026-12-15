import { requireUser } from "@/lib/auth/guards";
import { petEmoji } from "@/lib/models/OwnerViewModel";
import { serviceLabel } from "@/lib/models/Appoinmentviewmodel";
import AddPetButton from "@/components/pets/AddPetButton";
import ConfirmDeleteButton from "@/components/user/ConfirmDeleteButton";
import Link from "next/link";
import {scope} from "@/lib/di/container";
export const dynamic = "force-dynamic";

const TZ = "Europe/Bucharest";

const fmt = (d: Date) =>
    d.toLocaleString("ro-RO", { dateStyle: "medium", timeStyle: "short", timeZone: TZ });
const fmtDay = (d: Date) => d.toLocaleDateString("ro-RO", { dateStyle: "medium", timeZone: TZ });

export default async function UserHomePage() {
    const user = await requireUser();
    const now = new Date();

    const { pets, appointments, upcomingCount, subscription, vet } =
        await scope().resolve("userDashboardService").getDashboard(user);

    const today = now.toLocaleDateString("ro-RO", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: TZ,
    });

    return (
        <>
            {/* Antet */}
            <section className="hero">
                <div>
                    <p className="date">{today}</p>
                    <h1>Bună, {user.firstName}! 👋</h1>
                    <p className="heroText">
                        {pets.length === 0
                            ? "Începe prin a-ți adăuga primul animal de companie."
                            : "Iată un rezumat al animalelor, programărilor și abonamentului tău."}
                    </p>
                </div>
                <div className="heroArt" aria-hidden>
                    <span>🐶</span>
                    <span>🐱</span>
                </div>
            </section>

            {/* Statistici */}
            <div className="stats">
                <div className="statCard mint">
                    <span className="statIcon">🐾</span>
                    <div>
                        <strong>{pets.length}</strong>
                        <small>{pets.length === 1 ? "Animal" : "Animale"}</small>
                    </div>
                </div>
                <div className="statCard sky">
                    <span className="statIcon">📅</span>
                    <div>
                        <strong>{upcomingCount}</strong>
                        <small>Programări viitoare</small>
                    </div>
                </div>
                <div className="statCard peach">
                    <span className="statIcon">⭐</span>
                    <div>
                        <strong>{subscription ? subscription.plan.name : "—"}</strong>
                        <small>Abonament activ</small>
                    </div>
                </div>
            </div>

            <div className="grid">
                {/* Animale */}
                <section className="card" id="pets">
                    <div className="cardHead">
                        <h2>🐾 Animalele mele</h2>
                        <span className="countPill">{pets.length}</span>
                    </div>

                    <AddPetButton endpoint="/api/me/pets" />

                    {pets.length === 0 ? (
                        <div className="empty">
                            <span>🐶</span>
                            <p>Nu ai adăugat încă niciun animal.</p>
                        </div>
                    ) : (
                        <div className="clientPetsList">
                            {pets.map(p => (
                                <div key={p.id} className="clientPetItem">
                                    <div className="clientPetAvatar">{petEmoji(p.type)}</div>
                                    <div className="clientPetInfo">
                                        <strong>{p.name}</strong>
                                        <span>
                                            {[p.type, p.breed, p.age !== null ? `${p.age} ani` : null]
                                                .filter(Boolean)
                                                .join(" · ")}
                                        </span>
                                    </div>
                                    <ConfirmDeleteButton
                                        variant="icon"
                                        icon="🐾"
                                        endpoint={`/api/me/pets/${p.id}`}
                                        ariaLabel={`Șterge animalul ${p.name}`}
                                        title="Ștergi animalul?"
                                        description={
                                            <>
                                                <strong>{p.name}</strong> va fi eliminat din contul tău.
                                                Programările lui rămân în istoric, fără animal asociat.
                                            </>
                                        }
                                    />
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <div className="side">
                    {/* Programări */}
                    <section className="card">
                        <div className="cardHead">
                            <h2>📅 Programări viitoare</h2>
                        </div>
                        {pets.length > 0 ? (
                            <Link href="/user/appointments/new" className="addPetToggle">＋ Programare nouă</Link>
                        ) : (
                            <p>Adaugă un animal pentru a putea face programări.</p>
                        )}
                        {appointments.length === 0 ? (
                            <div className="empty">
                                <span>🗓️</span>
                                <p>Nu ai programări viitoare.</p>
                            </div>
                        ) : (
                            <ul className="upcoming">
                                {appointments.map(a => (
                                    <li key={a.id}>
                                        <div>
                                            <span className={`badge svc${a.service}`}>{serviceLabel(a.service)}</span>
                                            {a.pet && <small className="apptPet"> · {a.pet.name}</small>}
                                        </div>
                                        <span className="upDate">{fmt(a.date)}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    {/* Abonament */}
                    <section className="card">
                        <div className="cardHead">
                            <h2>⭐ Abonamentul meu</h2>
                        </div>

                        {subscription ? (
                            <>
                                <div className="planName">
                                    <span>{subscription.plan.name}</span>
                                    <span className="price">{subscription.plan.price} lei</span>
                                </div>
                                <p className="planNote">
                                    Activ din {fmtDay(subscription.startDate)}
                                    {subscription.plan.priority ? " · Prioritate la programări" : ""}
                                </p>
                                {subscription.plan.services.length > 0 && (
                                    <ul className="upcoming">
                                        {subscription.plan.services.map(s => (
                                            <li key={s.service}>
                                                <span className="upService">{serviceLabel(s.service)}</span>
                                                <span className="upDate">{s.perMonth} / lună</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                {pets.length > 0 ? (
                                    <Link href="/user/plans" className="addPetToggle">Alege alt plan</Link>
                                ) : (
                                    <p>Adaugă un animal pentru a putea alege alt plan.</p>
                                )}
                            </>
                        ) : (
                            <div className="empty">
                                <span>📋</span>
                                {pets.length > 0 ? (
                                    <>
                                        <p>Nu ai un abonament activ.</p>
                                        <Link href="/user/plans" className="addPetToggle">Vezi planurile</Link>
                                    </>
                                ) : (
                                    <p>Adaugă un animal pentru a putea alege un plan.</p>
                                )}
                            </div>
                        )}
                    </section>

                    {/* Veterinar */}
                    {vet && (
                        <section className="card">
                            <div className="cardHead">
                                <h2>🩺 Veterinarul tău</h2>
                            </div>
                            <div className="vetCard">
                                <div className="vetAvatar">🩺</div>
                                <div>
                                    <strong>{vet.firstName} {vet.lastName}</strong>
                                    <small style={{ display: "block" }}>Nr: {vet.phone}</small>
                                </div>
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </>
    );
}
