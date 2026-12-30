"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { EventExperience, MediaReference, Show } from "@/domain/schemas";
import { fuiRepository } from "@/data/indexedDbRepo";
import { compressImage } from "@/media/imageCompressor";

async function toDataUrl(file: File): Promise<string> {
  const blob = await compressImage(file, { maxDimension: 1600, quality: 0.84 });
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Falha ao ler imagem."));
    reader.onerror = () => reject(new Error("Falha ao ler imagem."));
    reader.readAsDataURL(blob);
  });
}

export function ExperienceGallery({ id }: { id: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<"show" | "event">("show");
  const [media, setMedia] = useState<MediaReference[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      const show = await fuiRepository.get("shows", id);
      const event = show ? undefined : await fuiRepository.get("events", id);
      if (!active) return;
      if (show) {
        setType("show");
        setMedia(show.gallery ?? []);
      } else if (event) {
        setType("event");
        setMedia(event.gallery ?? []);
      } else
        setError("Não foi possível localizar a galeria desta experiência.");
      setLoading(false);
    })().catch(() => {
      if (active) {
        setError("Não foi possível carregar a galeria.");
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [id]);

  async function persist(next: MediaReference[]) {
    if (type === "show") {
      const show = await fuiRepository.get("shows", id);
      if (!show) throw new Error("Show não encontrado.");
      await fuiRepository.put("shows", {
        ...show,
        gallery: next,
        updatedAt: new Date().toISOString(),
      } satisfies Show);
    } else {
      const event = await fuiRepository.get("events", id);
      if (!event) throw new Error("Evento não encontrado.");
      await fuiRepository.put("events", {
        ...event,
        gallery: next,
        updatedAt: new Date().toISOString(),
      } satisfies EventExperience);
    }
    setMedia(next);
  }

  async function addImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    setProcessing(true);
    setError("");
    try {
      const additions: MediaReference[] = [];
      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;
        if (file.size > 50 * 1024 * 1024) {
          throw new Error(`${file.name}: o arquivo original ultrapassa 50 MB.`);
        }

        const dataUrl = await toDataUrl(file);
        const compressedSize = Math.round(dataUrl.length * 0.75);

        if (compressedSize > 8 * 1024 * 1024) {
          throw new Error(
            `${file.name}: não foi possível reduzir a imagem para menos de 8 MB.`,
          );
        }
        additions.push({
          id: crypto.randomUUID(),
          kind: "image",
          name: file.name,
          mimeType: "image/jpeg",
          sizeBytes: Math.round(dataUrl.length * 0.75),
          storage: "inline",
          dataUrl,
          createdAt: new Date().toISOString(),
        });
      }
      if (!additions.length)
        throw new Error("Selecione pelo menos uma imagem válida.");
      await persist([...media, ...additions]);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível adicionar as imagens.",
      );
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function removeImage(mediaId: string) {
    if (!window.confirm("Remover esta foto da experiência?")) return;
    try {
      await persist(media.filter((item) => item.id !== mediaId));
      setError("");
    } catch {
      setError("Não foi possível remover a foto.");
    }
  }

  return (
    <section className="experience-gallery">
      <div className="section-heading">
        <div>
          <span className="eyebrow">FRAGMENTOS DA NOITE</span>
          <h2>Galeria de memórias</h2>
          <p>Fotos que ajudam você a reviver essa experiência.</p>
        </div>
        <label
          className={`primary-button gallery-upload ${processing ? "is-disabled" : ""}`}
        >
          {processing ? "Preparando fotos..." : "＋ Adicionar fotos"}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            disabled={processing || loading}
            onChange={(event) => void addImages(event)}
          />
        </label>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <div className="gallery-loading" role="status">
          Carregando galeria...
        </div>
      ) : media.length ? (
        <div className="gallery-grid">
          {media.map((item) => (
            <figure className="gallery-item" key={item.id}>
              {item.dataUrl ? (
                <img
                  src={item.dataUrl}
                  alt={item.name || "Foto da experiência"}
                  loading="lazy"
                />
              ) : (
                <div className="gallery-missing">
                  Imagem não disponível neste dispositivo
                </div>
              )}
              <figcaption>
                <span title={item.name}>{item.name}</span>
                <button
                  type="button"
                  aria-label={`Remover ${item.name}`}
                  onClick={() => void removeImage(item.id)}
                >
                  Remover
                </button>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="gallery-empty">
          <span aria-hidden="true">▧</span>
          <strong>Nenhuma foto por aqui ainda.</strong>
          <p>
            Adicione registros da noite, do palco ou de quem estava com você.
          </p>
          <button
            className="secondary-button"
            onClick={() => inputRef.current?.click()}
          >
            Adicionar primeira foto
          </button>
        </div>
      )}
    </section>
  );
}
