import AsyncStorage from "@react-native-async-storage/async-storage";
import { DiagnosticResult } from "../types";
import {
  InstitutionInfo,
  QuizDraft,
  parseDiagnostics,
  parseInstitution,
  parseQuizDraft,
  safeParse,
} from "./storageValidation";

export type { InstitutionInfo, QuizDraft };

const DIAGNOSTICS_KEY = "@eco_diagnostic_history";
const INSTITUTION_KEY = "@eco_institution_info";
const QUIZ_DRAFT_KEY = "@eco_quiz_draft";

// In-memory fallback para garantir que o app nunca trave caso haja qualquer problema de I/O
let memoryDiagnostics: DiagnosticResult[] = [];
let memoryInstitution: InstitutionInfo | null = null;
let memoryDraft: QuizDraft | null = null;

async function persistJson(key: string, value: unknown, context: string): Promise<boolean> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.warn(`StorageService ${context} fallback:`, e);
    return false;
  }
}

async function removeStoredKey(key: string, context: string): Promise<boolean> {
  try {
    await AsyncStorage.removeItem(key);
    return true;
  } catch (e) {
    console.warn(`StorageService ${context} fallback:`, e);
    return false;
  }
}

export const StorageService = {
  async getDiagnostics(): Promise<DiagnosticResult[]> {
    try {
      const json = await AsyncStorage.getItem(DIAGNOSTICS_KEY);
      if (json) {
        const parsed = parseDiagnostics(safeParse(json));
        if (!parsed) {
          console.warn("StorageService getDiagnostics: histórico salvo em formato inválido, ignorado.");
          return memoryDiagnostics;
        }
        if (parsed.discarded > 0) {
          console.warn(`StorageService getDiagnostics: ${parsed.discarded} registro(s) inválido(s) ignorado(s).`);
        }
        memoryDiagnostics = parsed.valid;
        return parsed.valid;
      }
      return memoryDiagnostics;
    } catch (e) {
      console.warn("StorageService getDiagnostics fallback:", e);
      return memoryDiagnostics;
    }
  },

  async saveDiagnostic(result: DiagnosticResult): Promise<boolean> {
    const existing = await this.getDiagnostics();
    const alreadySaved = existing.some((d) => d.id === result.id);
    // Diagnóstico novo entra no topo; um já salvo (ex.: ao gerar a consultoria de IA depois)
    // é atualizado no mesmo lugar, para não bagunçar a ordem do histórico e do painel.
    const updated = alreadySaved
      ? existing.map((d) => (d.id === result.id ? result : d))
      : [result, ...existing];
    memoryDiagnostics = updated;
    return persistJson(DIAGNOSTICS_KEY, updated, "saveDiagnostic");
  },

  async deleteDiagnostic(id: string): Promise<boolean> {
    const existing = await this.getDiagnostics();
    const updated = existing.filter((d) => d.id !== id);
    memoryDiagnostics = updated;
    return persistJson(DIAGNOSTICS_KEY, updated, "deleteDiagnostic");
  },

  async clearDiagnostics(): Promise<boolean> {
    memoryDiagnostics = [];
    return removeStoredKey(DIAGNOSTICS_KEY, "clearDiagnostics");
  },

  async getInstitution(): Promise<InstitutionInfo | null> {
    try {
      const json = await AsyncStorage.getItem(INSTITUTION_KEY);
      if (json) {
        const parsed = parseInstitution(safeParse(json));
        if (!parsed) {
          console.warn("StorageService getInstitution: dados da instituição inválidos, ignorados.");
          return memoryInstitution;
        }
        memoryInstitution = parsed;
        return parsed;
      }
      return memoryInstitution;
    } catch (e) {
      console.warn("StorageService getInstitution fallback:", e);
      return memoryInstitution;
    }
  },

  async saveInstitution(info: InstitutionInfo): Promise<boolean> {
    memoryInstitution = info;
    return persistJson(INSTITUTION_KEY, info, "saveInstitution");
  },

  async getQuizDraft(): Promise<QuizDraft | null> {
    try {
      const json = await AsyncStorage.getItem(QUIZ_DRAFT_KEY);
      if (json) {
        const parsed = parseQuizDraft(safeParse(json));
        if (!parsed) {
          console.warn("StorageService getQuizDraft: rascunho inválido, ignorado.");
          return memoryDraft;
        }
        memoryDraft = parsed;
        return parsed;
      }
      return memoryDraft;
    } catch (e) {
      console.warn("StorageService getQuizDraft fallback:", e);
      return memoryDraft;
    }
  },

  async saveQuizDraft(draft: QuizDraft): Promise<boolean> {
    memoryDraft = draft;
    return persistJson(QUIZ_DRAFT_KEY, draft, "saveQuizDraft");
  },

  async clearQuizDraft(): Promise<boolean> {
    memoryDraft = null;
    return removeStoredKey(QUIZ_DRAFT_KEY, "clearQuizDraft");
  },
};
