import {
  BadGatewayException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  VocabularyCardStatus,
  vocabularyCardCreateDtoSchema,
  vocabularyCardUpdateDtoSchema,
  vocabularyGenerateResultDtoSchema,
  vocabularyMapper,
  vocabularySetCreateDtoSchema,
  vocabularySetUpdateDtoSchema,
  type StudentVocabularyDto,
  type VocabularyCardCreateDto,
  type VocabularyCardDto,
  type VocabularyCardUpdateDto,
  type VocabularyGenerateRequestDto,
  type VocabularyGenerateResultDto,
  type VocabularyProgressUpdateDto,
  type VocabularyQuizDto,
  type VocabularyQuizQuestionDto,
  type VocabularyQuizQuery,
  type VocabularySetCreateDto,
  type VocabularySetUpdateDto,
  type VocabularySetWithCardsDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import vocabularyMapperExtend, {
  parseDistractors,
  vocabularySetWithCardsInclude
} from "../../common/mappers/vocabulary.mapper";
import {
  ensureAppointmentsOwnership,
  ensureCardOwnership,
  ensureSetOwnership
} from "./vocabulary.helpers";

type StudentClient = { id: number; clientIdentityId: number | null };

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

@Injectable()
export class VocabularyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService
  ) {}

  /* ------------------------------------------------------------------ */
  /*                     ML generation (text -> cards)                  */
  /* ------------------------------------------------------------------ */

  async generateFromText(dto: VocabularyGenerateRequestDto): Promise<VocabularyGenerateResultDto> {
    const baseUrl = this.config.get<string>("mlServiceUrl");
    if (!baseUrl) {
      throw new ServiceUnavailableException("ML service is not configured");
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);

    try {
      const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: dto.text,
          source_lang: dto.sourceLanguage ?? "en",
          target_lang: dto.targetLanguage ?? "uk",
          max_cards: dto.maxCards ?? 20
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        throw new BadGatewayException("ML service returned an error");
      }

      const payload: unknown = await response.json();
      const rawCards =
        payload &&
        typeof payload === "object" &&
        Array.isArray((payload as { cards?: unknown }).cards)
          ? (payload as { cards: unknown[] }).cards
          : [];

      const cards = rawCards
        .map((card) => {
          const item = (card ?? {}) as {
            term?: unknown;
            definition?: unknown;
            distractors?: unknown;
          };
          const term = typeof item.term === "string" ? item.term.trim() : "";
          const definition = typeof item.definition === "string" ? item.definition.trim() : "";
          const distractors = Array.isArray(item.distractors)
            ? item.distractors
                .filter((value): value is string => typeof value === "string")
                .map((value) => value.trim())
                .filter(Boolean)
            : [];
          return { term, definition, distractors };
        })
        .filter((card) => card.term.length > 0);

      return vocabularyGenerateResultDtoSchema.parse({ cards });
    } catch (error) {
      if (error instanceof BadGatewayException || error instanceof ServiceUnavailableException) {
        throw error;
      }
      throw new BadGatewayException("Failed to reach ML service");
    } finally {
      clearTimeout(timeout);
    }
  }

  /* ------------------------------------------------------------------ */
  /*                            Tutor: sets                             */
  /* ------------------------------------------------------------------ */

  async findAll(userId: number): Promise<VocabularySetWithCardsDto[]> {
    const sets = await this.prisma.vocabularySet.findMany({
      where: { userId, deletedAt: null },
      include: vocabularySetWithCardsInclude,
      orderBy: { createdAt: "desc" }
    });

    return sets.map((set) => vocabularyMapperExtend.toWithCardsDTO(set));
  }

  async findOne(userId: number, id: number): Promise<VocabularySetWithCardsDto> {
    const set = await this.prisma.vocabularySet.findFirst({
      where: { id, userId, deletedAt: null },
      include: vocabularySetWithCardsInclude
    });

    if (!set) {
      throw new NotFoundException("Vocabulary set not found");
    }

    return vocabularyMapperExtend.toWithCardsDTO(set);
  }

  async create(userId: number, dto: VocabularySetCreateDto): Promise<VocabularySetWithCardsDto> {
    const parsed = vocabularySetCreateDtoSchema.parse(vocabularyMapper.toCreateDTO(dto));

    await ensureAppointmentsOwnership(this.prisma, userId, parsed.appointmentIds ?? []);

    const set = await this.prisma.vocabularySet.create({
      data: {
        userId,
        title: parsed.title,
        description: parsed.description ?? null,
        sourceLanguage: parsed.sourceLanguage ?? null,
        targetLanguage: parsed.targetLanguage ?? null,
        cards: {
          create: (parsed.cards ?? []).map((card, index) => ({
            term: card.term,
            definition: card.definition,
            position: card.position ?? index,
            distractors: card.distractors ?? []
          }))
        },
        lessonLinks: {
          create: (parsed.appointmentIds ?? []).map((appointmentId) => ({ appointmentId }))
        }
      },
      include: vocabularySetWithCardsInclude
    });

    return vocabularyMapperExtend.toWithCardsDTO(set);
  }

  async update(
    userId: number,
    id: number,
    dto: VocabularySetUpdateDto
  ): Promise<VocabularySetWithCardsDto> {
    await ensureSetOwnership(this.prisma, userId, id);

    const parsed = vocabularySetUpdateDtoSchema.parse(vocabularyMapper.toUpdateDTO(dto));

    await this.prisma.vocabularySet.update({
      where: { id },
      data: parsed
    });

    return this.findOne(userId, id);
  }

  async remove(userId: number, id: number): Promise<void> {
    await ensureSetOwnership(this.prisma, userId, id);

    await this.prisma.vocabularySet.update({
      where: { id },
      data: { deletedAt: new Date() }
    });
  }

  /* ------------------------------------------------------------------ */
  /*                            Tutor: cards                           */
  /* ------------------------------------------------------------------ */

  async addCard(
    userId: number,
    setId: number,
    dto: VocabularyCardCreateDto
  ): Promise<VocabularyCardDto> {
    await ensureSetOwnership(this.prisma, userId, setId);

    const parsed = vocabularyCardCreateDtoSchema.parse(vocabularyMapper.toCardCreateDTO(dto));

    const aggregate = await this.prisma.vocabularyCard.aggregate({
      where: { setId },
      _max: { position: true }
    });
    const position = parsed.position ?? (aggregate._max.position ?? -1) + 1;

    const card = await this.prisma.vocabularyCard.create({
      data: {
        setId,
        term: parsed.term,
        definition: parsed.definition,
        position,
        distractors: parsed.distractors ?? []
      }
    });

    return vocabularyMapperExtend.toCardRecordDTO(card);
  }

  async updateCard(
    userId: number,
    cardId: number,
    dto: VocabularyCardUpdateDto
  ): Promise<VocabularyCardDto> {
    await ensureCardOwnership(this.prisma, userId, cardId);

    const parsed = vocabularyCardUpdateDtoSchema.parse(vocabularyMapper.toCardUpdateDTO(dto));

    const card = await this.prisma.vocabularyCard.update({
      where: { id: cardId },
      data: {
        ...(parsed.term !== undefined ? { term: parsed.term } : {}),
        ...(parsed.definition !== undefined ? { definition: parsed.definition } : {}),
        ...(parsed.position !== undefined ? { position: parsed.position } : {}),
        ...(parsed.distractors !== undefined ? { distractors: parsed.distractors } : {})
      }
    });

    return vocabularyMapperExtend.toCardRecordDTO(card);
  }

  async removeCard(userId: number, cardId: number): Promise<void> {
    await ensureCardOwnership(this.prisma, userId, cardId);

    await this.prisma.vocabularyCard.delete({ where: { id: cardId } });
  }

  /* ------------------------------------------------------------------ */
  /*                         Tutor: lesson links                       */
  /* ------------------------------------------------------------------ */

  async linkAppointment(
    userId: number,
    setId: number,
    appointmentId: number
  ): Promise<VocabularySetWithCardsDto> {
    await ensureSetOwnership(this.prisma, userId, setId);
    await ensureAppointmentsOwnership(this.prisma, userId, [appointmentId]);

    await this.prisma.vocabularySetLink.upsert({
      where: { setId_appointmentId: { setId, appointmentId } },
      create: { setId, appointmentId },
      update: {}
    });

    return this.findOne(userId, setId);
  }

  async unlinkAppointment(userId: number, setId: number, appointmentId: number): Promise<void> {
    await ensureSetOwnership(this.prisma, userId, setId);

    await this.prisma.vocabularySetLink.deleteMany({ where: { setId, appointmentId } });
  }

  /* ------------------------------------------------------------------ */
  /*                       Student-facing vocabulary                   */
  /* ------------------------------------------------------------------ */

  async getStudentVocabulary(
    client: StudentClient,
    filters: { setId?: number; appointmentId?: number } = {}
  ): Promise<StudentVocabularyDto> {
    const clientIds = await this.resolveClientIds(client);

    const cards = await this.prisma.vocabularyCard.findMany({
      where: this.studentCardWhere(clientIds, filters),
      include: {
        set: { select: { id: true, title: true } },
        progress: {
          where: { clientId: { in: clientIds } },
          orderBy: { updatedAt: "desc" },
          take: 1,
          select: { status: true }
        }
      },
      orderBy: [{ setId: "asc" }, { position: "asc" }]
    });

    const items = cards.map((card) => ({
      id: card.id,
      term: card.term,
      definition: card.definition,
      status: (card.progress[0]?.status ?? VocabularyCardStatus.New) as VocabularyCardStatus,
      setId: card.setId,
      setTitle: card.set.title
    }));

    const total = items.length;
    const known = items.filter((item) => item.status === VocabularyCardStatus.Known).length;
    const progressPercent = total === 0 ? 0 : Math.round((known / total) * 100);

    return { cards: items, total, known, progressPercent };
  }

  async updateProgress(client: StudentClient, dto: VocabularyProgressUpdateDto): Promise<void> {
    const clientIds = await this.resolveClientIds(client);

    const accessible = await this.prisma.vocabularyCard.count({
      where: { id: dto.cardId, ...this.studentCardWhere(clientIds, {}) }
    });

    if (accessible === 0) {
      throw new NotFoundException("Vocabulary card not found");
    }

    await this.prisma.vocabularyCardProgress.upsert({
      where: { cardId_clientId: { cardId: dto.cardId, clientId: client.id } },
      create: {
        cardId: dto.cardId,
        clientId: client.id,
        status: dto.status,
        lastReviewedAt: new Date()
      },
      update: {
        status: dto.status,
        lastReviewedAt: new Date()
      }
    });
  }

  async generateQuiz(
    client: StudentClient,
    query: VocabularyQuizQuery
  ): Promise<VocabularyQuizDto> {
    const clientIds = await this.resolveClientIds(client);

    const cards = await this.prisma.vocabularyCard.findMany({
      where: this.studentCardWhere(clientIds, {
        setId: query.setId,
        appointmentId: query.appointmentId
      }),
      select: { id: true, term: true, definition: true, distractors: true }
    });

    const pool = cards.map((card) => ({
      id: card.id,
      term: card.term,
      definition: card.definition,
      distractors: parseDistractors(card.distractors)
    }));

    return { questions: this.buildQuizQuestions(pool, query.limit) };
  }

  /* ------------------------------------------------------------------ */
  /*                              Internals                            */
  /* ------------------------------------------------------------------ */

  private async resolveClientIds(client: StudentClient): Promise<number[]> {
    if (client.clientIdentityId === null) {
      return [client.id];
    }

    const siblings = await this.prisma.client.findMany({
      where: { clientIdentityId: client.clientIdentityId, archivedAt: null },
      select: { id: true }
    });

    const ids = siblings.map((sibling) => sibling.id);

    return ids.length > 0 ? ids : [client.id];
  }

  private studentCardWhere(
    clientIds: number[],
    filters: { setId?: number; appointmentId?: number }
  ): Prisma.VocabularyCardWhereInput {
    return {
      ...(filters.setId !== undefined ? { setId: filters.setId } : {}),
      set: {
        deletedAt: null,
        lessonLinks: {
          some: {
            ...(filters.appointmentId !== undefined
              ? { appointmentId: filters.appointmentId }
              : {}),
            appointment: {
              participants: { some: { clientOffering: { clientId: { in: clientIds } } } }
            }
          }
        }
      }
    };
  }

  private buildQuizQuestions(
    pool: { id: number; term: string; definition: string; distractors: string[] }[],
    limit?: number
  ): VocabularyQuizQuestionDto[] {
    if (pool.length < 2) {
      return [];
    }

    const allDefinitions = pool.map((card) => card.definition);
    const selected = shuffle(pool).slice(0, limit ?? pool.length);

    return selected
      .map((card) => {
        const distractors = this.pickDistractors(card, allDefinitions);

        if (distractors.length === 0) {
          return null;
        }

        const options = shuffle([card.definition, ...distractors]);
        const correctIndex = options.indexOf(card.definition);

        return { cardId: card.id, term: card.term, options, correctIndex };
      })
      .filter((question): question is VocabularyQuizQuestionDto => question !== null);
  }

  private pickDistractors(
    card: { definition: string; distractors: string[] },
    allDefinitions: string[]
  ): string[] {
    const candidates = [...new Set([...card.distractors, ...allDefinitions])].filter(
      (value) => value !== card.definition
    );

    return shuffle(candidates).slice(0, 3);
  }
}
