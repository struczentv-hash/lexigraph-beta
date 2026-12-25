import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { AuthenticatedUser } from "../auth/auth.guard.js";
import { TsvImportService } from "./tsv-import.service.js";
import { VOCABULARY_PACKS, type VocabularyPack, type VocabularyPackEntry } from "./vocabulary-packs.catalog.js";

const IMPORT_MAPPING = { word: "word", pos: "pos", vietnameseMeaning: "vietnameseMeaning", definition: "definition", example: "example", translation: "translation", cefrBand: "cefrBand", lexicalType: "lexicalType" } as const;
function tsvCell(value: string): string { return `"${value.replace(/"/g, '""')} "`.replace(/" $/, '"'); }
function packTsv(entries: VocabularyPackEntry[]): string {
  const fields = ["word", "pos", "vietnameseMeaning", "definition", "example", "translation", "cefrBand", "lexicalType"] as const;
  return [fields.join("\t"), ...entries.map(entry => fields.map(field => tsvCell(entry[field])).join("\t"))].join("\n");
}

@Injectable()
export class VocabularyPacksService {
  constructor(private readonly imports: TsvImportService) {}

  list() {
    return VOCABULARY_PACKS.map(({ entries, ...pack }) => ({ ...pack, entryCount: entries.length }));
  }

  get(packId: string): VocabularyPack {
    const pack = VOCABULARY_PACKS.find(item => item.id === packId);
    if (!pack) throw new NotFoundException("Vocabulary Pack not found.");
    return pack;
  }

  async preview(user: AuthenticatedUser, workspaceId: string, packId: string, idempotencyKey: string) {
    const pack = this.get(packId);
    if (typeof idempotencyKey !== "string" || !/^[a-zA-Z0-9:_-]{8,80}$/.test(idempotencyKey)) {
      throw new BadRequestException("A valid pack import idempotencyKey is required.");
    }
    return this.imports.preview(user, workspaceId, {
      filename: `vocabulary-pack:${pack.id}@${pack.version}`,
      tsv: packTsv(pack.entries),
      mapping: IMPORT_MAPPING,
      idempotencyKey: `pack:${pack.id}@${pack.version}:${idempotencyKey}`,
    });
  }

  commit(user: AuthenticatedUser, batchId: string) {
    return this.imports.commit(user, batchId);
  }
}
