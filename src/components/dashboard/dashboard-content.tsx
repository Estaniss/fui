"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { EventExperience, Show } from "@/domain/schemas";
import { fuiRepository } from "@/data/indexedDbRepo";

type DashboardData = {
  shows: Show[];
  events: EventExperience[];
  artistCount: number;
  goalCount: number;
};

type TimelineItem = {
  id: string;
  title: string;
  subtitle: string;
  startsAt: string;
  kind: "show" | "event";
  href: string;
  coverUrl?: string;
  rating?: number;
};

const EMPTY_DATA: DashboardData = {
  shows: [],
  events: [],
  artistCount: 0,
  goalCount: 0,
};

function formatDate(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("pt-BR", options).format(new Date(value));
}

function getMediaUrl(media?: { dataUrl?: string; externalUrl?: string }) {
  return media?.dataUrl || media?.externalUrl || undefined;
}

function getTimelineItem(show: Show): TimelineItem {
  return {
    id: show.id,
    title: show.title,
    subtitle: [show.city, show.country].filter(Boolean).join(" · "),
    startsAt: show.startsAt,
    kind: "show",
    href: "/shows",
    coverUrl: getMediaUrl(show.cover),
    rating: show.rating,
  };
}

function getEventTimelineItem(event: EventExperience): TimelineItem {
  return {
    id: event.id,
    title: event.title,
    subtitle: [event.city, event.country].filter(Boolean).join(" · "),
    startsAt: event.startsAt,
    kind: "event",
    href: "/events",
    coverUrl: getMediaUrl(event.cover),
    rating: event.rating,
  };
}

export function DashboardContent() {
  const [data, setData] = useState<DashboardData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [storageWarning, setStorageWarning] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setLoadError(false);
      setStorageWarning(false);

      try {
        const [shows, events, artists, goals] = await Promise.all([
          fuiRepository.getAll("shows"),
          fuiRepository.getAll("events"),
          fuiRepository.getAll("artists"),
          fuiRepository.getAll("goals"),
        ]);

        if (!active) return;

        setData({
          shows,
          events,
          artistCount: artists.length,
          goalCount: goals.filter((goal) => !goal.achieved).length,
        });

        setStorageWarning(fuiRepository.isUsingMemoryFallback);
      } catch {
        if (!active) return;

        setLoadError(true);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      active = false;
    };
  }, [retryCount]);

  const timeline = useMemo(() => {
    return [
      ...data.shows.map(getTimelineItem),
      ...data.events.map(getEventTimelineItem),
    ].sort(
      (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
    );
  }, [data.events, data.shows]);

  const now = Date.now();

  const upcoming = timeline
    .filter((item) => new Date(item.startsAt).getTime() >= now)
    .slice(0, 3);

  const pastExperiences = timeline
    .filter((item) => new Date(item.startsAt).getTime() < now)
    .reverse();

  const featuredMemory = pastExperiences[0];

  const recent = pastExperiences.slice(
    featuredMemory ? 1 : 0,
    featuredMemory ? 4 : 3,
  );

  const totalExperiences = data.shows.length + data.events.length;
  const thisYear = new Date().getFullYear();

  const yearCount = timeline.filter(
    (item) => new Date(item.startsAt).getFullYear() === thisYear,
  ).length;

  function retryDashboard() {
    setRetryCount((current) => current + 1);
  }

  return (
    <section className="dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <span className="eyebrow">SEU UNIVERSO FUI!</span>
          <h1>
            Que bom ter você <span>de volta.</span>
          </h1>
          <p>Um lugar para guardar tudo o que faz a vida valer o replay.</p>
        </div>

        <Link
          className="primary-button dashboard-add-button"
          href="/experiences/new"
        >
          <span aria-hidden="true">＋</span>
          Registrar experiência
        </Link>
      </div>

      {storageWarning && !loadError && (
        <p className="dashboard-storage-warning" role="status">
          Não foi possível acessar o armazenamento persistente. Os dados desta
          sessão podem não ficar salvos após fechar o navegador.
        </p>
      )}

      {loadError && (
        <div className="dashboard-storage-warning" role="alert">
          <p>
            Não foi possível carregar os dados do seu dashboard. Suas
            experiências podem continuar armazenadas no navegador.
          </p>

          <button
            className="primary-button"
            type="button"
            onClick={retryDashboard}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <div className="dashboard-stats" aria-label="Resumo da coleção">
        <article className="dashboard-stat dashboard-stat-featured">
          <span className="dashboard-stat-icon" aria-hidden="true">
            ▣
          </span>
          <span className="dashboard-stat-label">EXPERIÊNCIAS NA COLEÇÃO</span>
          <strong>{loading || loadError ? "—" : totalExperiences}</strong>
          <span className="dashboard-stat-foot">
            Shows, festivais e cultura
          </span>
        </article>

        <article className="dashboard-stat">
          <span className="dashboard-stat-icon" aria-hidden="true">
            ◉
          </span>
          <span className="dashboard-stat-label">ARTISTAS CONHECIDOS</span>
          <strong>{loading || loadError ? "—" : data.artistCount}</strong>
          <span className="dashboard-stat-foot">No seu repertório</span>
        </article>

        <article className="dashboard-stat">
          <span className="dashboard-stat-icon" aria-hidden="true">
            ✳
          </span>
          <span className="dashboard-stat-label">NESTE ANO</span>
          <strong>{loading || loadError ? "—" : yearCount}</strong>
          <span className="dashboard-stat-foot">
            Experiências em {thisYear}
          </span>
        </article>

        <article className="dashboard-stat">
          <span className="dashboard-stat-icon" aria-hidden="true">
            ◎
          </span>
          <span className="dashboard-stat-label">PLANOS NA LISTA</span>
          <strong>{loading || loadError ? "—" : data.goalCount}</strong>
          <span className="dashboard-stat-foot">Vontades para realizar</span>
        </article>
      </div>

      {!loading && !loadError && featuredMemory && (
        <section className="dashboard-featured-memory">
          <div className="dashboard-memory-image">
            {featuredMemory.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={featuredMemory.coverUrl}
                alt={`Capa de ${featuredMemory.title}`}
              />
            ) : (
              <div className="dashboard-memory-placeholder">
                <span aria-hidden="true">F!</span>
                <small>UMA MEMÓRIA PARA GUARDAR</small>
              </div>
            )}

            <span className="dashboard-memory-image-label">
              SUA ÚLTIMA EXPERIÊNCIA
            </span>
          </div>

          <div className="dashboard-featured-copy">
            <span className="eyebrow">A VIDA ACONTECEU AQUI</span>

            <span className="dashboard-featured-number">
              MEMÓRIA EM DESTAQUE
            </span>

            <h2>{featuredMemory.title}</h2>

            <p>
              {formatDate(featuredMemory.startsAt, {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </p>

            {featuredMemory.subtitle && (
              <p className="dashboard-featured-location">
                <span aria-hidden="true">⌖</span>
                {featuredMemory.subtitle}
              </p>
            )}

            <div className="dashboard-featured-footer">
              {featuredMemory.rating && (
                <span
                  className="dashboard-featured-rating"
                  aria-label={`Avaliação: ${featuredMemory.rating} de 5`}
                >
                  {"★".repeat(featuredMemory.rating)}
                  <span>{"☆".repeat(5 - featuredMemory.rating)}</span>
                </span>
              )}

              <Link href={featuredMemory.href}>
                Rever experiência <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="dashboard-columns">
        <section className="dashboard-section dashboard-upcoming">
          <div className="dashboard-section-heading">
            <div>
              <span className="eyebrow">JÁ PODE IR SE ANIMANDO</span>
              <h2>
                O que vem aí<span>?</span>
              </h2>
            </div>

            <Link href="/agenda">
              Ver agenda <span aria-hidden="true">↗</span>
            </Link>
          </div>

          {loading ? (
            <div
              className="dashboard-list-placeholder"
              role="status"
              aria-label="Carregando agenda"
              aria-busy="true"
            >
              <i />
              <i />
              <i />
            </div>
          ) : loadError ? (
            <p className="dashboard-empty-inline" role="status">
              A agenda ficará disponível quando os dados forem carregados.
            </p>
          ) : upcoming.length ? (
            <div className="dashboard-timeline">
              {upcoming.map((item) => (
                <Link
                  className="dashboard-timeline-item"
                  href={item.href}
                  key={`${item.kind}-${item.id}`}
                >
                  <div className="dashboard-date-block">
                    <strong>
                      {formatDate(item.startsAt, { day: "2-digit" })}
                    </strong>
                    <span>
                      {formatDate(item.startsAt, { month: "short" })
                        .replace(".", "")
                        .toUpperCase()}
                    </span>
                  </div>

                  <div className="dashboard-timeline-copy">
                    <strong>{item.title}</strong>
                    <span>{item.subtitle || "Local a definir"}</span>
                  </div>

                  <span className="dashboard-kind">
                    {item.kind === "show" ? "SHOW" : "EVENTO"}
                  </span>

                  <span className="dashboard-arrow" aria-hidden="true">
                    ↗
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="dashboard-empty-inline">
              <span aria-hidden="true">✳</span>
              <strong>Seu próximo momento ainda está em aberto.</strong>
              <p>
                Quando você adicionar uma experiência futura, ela aparece aqui.
              </p>
              <Link href="/agenda">
                Explorar agenda <span aria-hidden="true">↗</span>
              </Link>
            </div>
          )}
        </section>

        <section className="dashboard-section dashboard-recent">
          <div className="dashboard-section-heading">
            <div>
              <span className="eyebrow">BOAS LEMBRANÇAS</span>
              <h2>
                Últimas experiências<span>.</span>
              </h2>
            </div>

            <Link href="/shows">
              Ver coleção <span aria-hidden="true">↗</span>
            </Link>
          </div>

          {loading ? (
            <div
              className="dashboard-list-placeholder"
              role="status"
              aria-label="Carregando coleção"
              aria-busy="true"
            >
              <i />
              <i />
              <i />
            </div>
          ) : loadError ? (
            <p className="dashboard-empty-inline" role="status">
              A coleção ficará disponível quando os dados forem carregados.
            </p>
          ) : recent.length ? (
            <div className="dashboard-timeline">
              {recent.map((item) => (
                <Link
                  className="dashboard-timeline-item"
                  href={item.href}
                  key={`${item.kind}-${item.id}`}
                >
                  <div className="dashboard-date-block dashboard-date-muted">
                    <strong>
                      {formatDate(item.startsAt, { day: "2-digit" })}
                    </strong>
                    <span>
                      {formatDate(item.startsAt, { month: "short" })
                        .replace(".", "")
                        .toUpperCase()}
                    </span>
                  </div>

                  <div className="dashboard-timeline-copy">
                    <strong>{item.title}</strong>
                    <span>{item.subtitle || "Local não informado"}</span>
                  </div>

                  <span className="dashboard-kind">
                    {item.kind === "show" ? "SHOW" : "EVENTO"}
                  </span>

                  <span className="dashboard-arrow" aria-hidden="true">
                    ↗
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="dashboard-empty-inline">
              <span aria-hidden="true">▤</span>
              <strong>As histórias começam com um primeiro registro.</strong>
              <p>
                Adicione um show ou uma experiência cultural para montar sua
                coleção.
              </p>
              <Link href="/shows">
                Ir para meus shows <span aria-hidden="true">↗</span>
              </Link>
            </div>
          )}
        </section>
      </div>

      <section className="dashboard-callout">
        <div className="dashboard-callout-mark" aria-hidden="true">
          F!
        </div>

        <div>
          <span className="eyebrow">CADA EXPERIÊNCIA CONTA</span>
          <h2>
            Não é só sobre onde você foi.
            <br />É sobre o que ficou com você.
          </h2>
          <p>Guarde os detalhes. Reviva os momentos. Construa sua história.</p>
        </div>

        <Link href="/shows" aria-label="Abrir minha coleção">
          Abrir coleção <span aria-hidden="true">↗</span>
        </Link>
      </section>
    </section>
  );
}
