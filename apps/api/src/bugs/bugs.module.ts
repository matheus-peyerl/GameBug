// ⚠️ Os desvios deste módulo são PROPOSITAIS (gabarito do treino de QA): não corrija, não remova, não "limpe".
import { Global, Inject, Module, type OnModuleInit } from "@nestjs/common";
import { BugCatalog, CATALOG } from "./catalog";
import { CustomPacksService } from "./custom-packs.service";
import { MOBILE_PACK_EXTRAS, PACKS, validatePacks } from "./packs";
import { BUG_CATALOG, BUG_PACKS, type BugPacks } from "./tokens";

// Os tokens ficam num arquivo à parte (o CustomPacksService também os usa, sem import circular).
export { BUG_CATALOG, BUG_PACKS, type BugPacks } from "./tokens";

@Global()
@Module({
  providers: [
    { provide: BUG_CATALOG, useValue: CATALOG },
    { provide: BUG_PACKS, useValue: PACKS },
    CustomPacksService,
  ],
  exports: [BUG_CATALOG, BUG_PACKS, CustomPacksService],
})
export class BugsModule implements OnModuleInit {
  constructor(
    @Inject(BUG_CATALOG) private readonly catalog: BugCatalog,
    @Inject(BUG_PACKS) private readonly packs: BugPacks,
  ) {}

  /** A API não sobe com um pacote que cita bug inexistente. */
  onModuleInit(): void {
    validatePacks(this.catalog, this.packs);
    // Os extras do app só existem no catálogo real (os testes trocam o catálogo e os pacotes).
    if (this.packs === PACKS) validatePacks(this.catalog, MOBILE_PACK_EXTRAS);
  }
}
