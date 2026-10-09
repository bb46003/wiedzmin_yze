const { DiceTerm } = foundry.dice.terms;

export class WiedzminRoll extends foundry.dice.Roll {
  static DIALOG_TEMPLATE = `systems/wiedzmin_yze/templates/dialogs/wiedzmin-roll.hbs`;
  static CHAT_TEMPLATE = `systems/wiedzmin_yze/templates/chat/wiedzmin-roll.hbs`;
  static DIALOG_CZRPANIE = `systems/wiedzmin_yze/templates/dialogs/wiedzmin-czerpanie.hbs`;
  static CHAT_CZERPANIE = `systems/wiedzmin_yze/templates/chat/wiedzmin-czerpanie.hbs`;
  static DIALOG_TEMPLATE_ATAK_BRONI = `systems/wiedzmin_yze/templates/dialogs/wiedzmin-atak-bronia.hbs`;
  static CHAT_TEMPLATE_ATAK_BRONI = `systems/wiedzmin_yze/templates/chat/wiedzmin-atak-bronia.hbs`;
  static CHAT_TEMPLATE_UNIKI =
    "systems/wiedzmin_yze/templates/chat/wiedzmin-uniki.hbs";
  static DIALOG_TEMPLATE_RZUCANIE_CZAROW =
    "systems/wiedzmin_yze/templates/dialogs/wiedzmin-rzut-czar.hbs";
  static CHAT_TEMPLATE_CZAR =
    "systems/wiedzmin_yze/templates/chat/wiedzmin-czar.hbs";

  constructor(formula, data = {}, options = {}) {
    super(formula, data, options);
    this.options.adrenalina ??= 0;
  }

  /* -------------------------------------------- */
  /*  Dialog Creator                              */
  /* -------------------------------------------- */

  static async create({
    attribute = 0,
    skill = 0,
    adrenalina = 0,
    atrubutLabel = "",
    umiejkaLabel = "",
    actorID = null,
    umiejkaKey = "",
    atrybutKey = "",
    item,
    secondArtibute,
    messageID = "",
  } = {}) {
    const hasSecondAttribute =
      secondArtibute && Object.keys(secondArtibute).length > 0;
    const actor = await game.actors.get(actorID);
    const talenty = actor.items.filter((item) => item.type === "talenty");
    const maTelentBlokujacy = talenty.some(
      (item) => item.system?.usuwaForsowanie === true,
    );

    const content = await foundry.applications.handlebars.renderTemplate(
      this.DIALOG_TEMPLATE,
      {
        attribute,
        skill,
        adrenalina,
        item,
        secondArtibute,
        hasSecondAttribute,
        maTelentBlokujacy,
        umiejkaLabel,
      },
    );

    new foundry.applications.api.DialogV2({
      window: { title: "Wiedzmin Roll" },
      content,
      buttons: [
        {
          action: "roll",
          label: "Roll",
          default: true,
          callback: async (_event, _button, dialog) => {
            const mod = Number(dialog.element.querySelector("input[name=modifier]").value) || 0;
            let attributeVal = attribute;
            let atrubutLabelUse = atrubutLabel;
            let atrybutKeyUse = atrybutKey;
            if (hasSecondAttribute) {
              const select = dialog.element.querySelector(".wybrany-atr");
              const selectedOption = select.selectedOptions[0];

              attributeVal = Number(selectedOption.value);
              atrubutLabelUse = selectedOption.dataset.label;
              atrybutKeyUse = selectedOption.dataset.key;
            }
            const checked = Array.from(
              dialog.element.querySelectorAll('input[name="stosuje"]:checked'),
            );
            const selectedItems = checked.map((input) => {
              const index = Number(input.dataset.id);
              return item[index];
            });

            const talentBonus = await bonusZtalentów(selectedItems);
            const basePool = attributeVal + skill + mod + talentBonus;
            const formula =
              adrenalina > 0
                ? `${basePool}dn + ${adrenalina}da`
                : `${basePool}dn`;
            let flavor = "Test";
            let forsowanie = true;
            if (maTelentBlokujacy || actor.type === "npc") {
              forsowanie = false;
            }
            const roll = new WiedzminRoll(
              formula,
              {},
              {
                adrenalina,
                flavor: flavor,
                forsowanie: forsowanie,
                atrubutLabel: atrubutLabelUse,
                umiejkaLabel: umiejkaLabel,
                actorID: actorID,
                umiejkaKey: umiejkaKey,
                atrybutKey: atrybutKeyUse,
                item: selectedItems,
                type: "roll",
                messageID: messageID,
              },
            );

            await roll.toMessage();
          },
        },
      ],
    }).render({ force: true });
  }

  static async czerpanieMocy({
    attribute = 0,
    skill = 0,
    adrenalina = 0,
    atrubutLabel = "",
    umiejkaLabel = "",
    actorID = null,
    bonusDoCzerpania = 0,
    item = [],
    secondArtibute = null,
    atrybutKey = "",
    umiejkaKey = "",
  } = {}) {
     const actor = await game.actors.get(actorID);
    const maTelentBlokujacy = actor.items.some(
      (item) => item.system?.usuwaForsowanie === true,
    );
    const content = await foundry.applications.handlebars.renderTemplate(
      this.DIALOG_CZRPANIE,
      {
        bonusDoCzerpania,
        attribute,
        skill,
        atrubutLabel,
        umiejkaLabel,
        adrenalina,
        item,
      },
    );
   
    new foundry.applications.api.DialogV2({
      window: { title: "Czerpanie Mocy" },
      content,
      buttons: [
        {
          action: "roll",
          label: "Roll",
          default: true,
          callback: async (_event, _button, dialog) => {
            const typ = dialog.element.querySelector(
              "select[name='elementType']",
            ).selectedOptions[0];
            const typValue = typ.value;
            const typMod = Number(typ.dataset.mod);
            const wielkosc = dialog.element.querySelector(
              "select[name='elementSize']",
            ).selectedOptions[0];
            const wielkoscValue = wielkosc.value;
            const wielkoscMod = Number(wielkosc.dataset.mod);
            const attributeVal = attribute;
            const atrubutLabelUse = atrubutLabel;
            const atrybutKeyUse = atrybutKey;
            const checked = Array.from(
              dialog.element.querySelectorAll('input[name="stosuje"]:checked'),
            );
            const selectedItems = checked.map((input) => {
              const index = Number(input.dataset.id);
              return item[index];
            });

            const talentBonus = await bonusZtalentów(selectedItems);
            const basePool =
              attributeVal +
              skill +
              typMod +
              wielkoscMod +
              bonusDoCzerpania +
              talentBonus;
            const formula =
              adrenalina > 0
                ? `${basePool}dn + ${adrenalina}da`
                : `${basePool}dn`;
            let flavor = "Test";
            let forsowanie = true;
            if (maTelentBlokujacy || actor.type === "npc") {
              forsowanie = false;
            }
            const roll = new WiedzminRoll(
              formula,
              {},
              {
                adrenalina,
                flavor: flavor,
                forsowanie: forsowanie,
                atrubutLabel: atrubutLabelUse,
                umiejkaLabel: umiejkaLabel,
                actorID: actorID,
                umiejkaKey: umiejkaKey,
                atrybutKey: atrybutKeyUse,
                item: selectedItems,
                type: "czerpanie",
                zrodlo: typValue,
                wielkosc: wielkoscValue,
              },
            );
            await roll.toMessage();
          },
        },
      ],
    }).render({ force: true });
  }

  static async atakBronia({
    attribute = 0,
    skill = 0,
    adrenalina = 0,
    atrubutLabel = "",
    umiejkaLabel = "",
    actorID = null,
    item = [], // talents
    weaponId = null,
    attributesList = [],
    skillsList = [],
  } = {}) {
    const actor = await game.actors.get(actorID);
    let weapon;
    if (typeof weaponId === "string") {
      weapon = actor.items.get(weaponId);
    } else {
      weapon = weaponId;
    }
    const maTelentBlokujacy = actor.items.some(
      (item) => item.system?.usuwaForsowanie === true,
    );
    if (!weapon) {
      ui.notifications.error("Weapon not found");
      return;
    }
    const content = await foundry.applications.handlebars.renderTemplate(
      this.DIALOG_TEMPLATE_ATAK_BRONI,
      {
        attributesList,
        skillsList,
        atrubutLabel,
        umiejkaLabel,
        adrenalina,
        item,
        weapon: weapon,
        hasSecondAttribute: false,
      },
    );
    const cel = game.user.targets;
    new foundry.applications.api.DialogV2({
      window: { title: `Atak: ${weapon.name}` },
      classes: ["wiedzmin-dialog", "atak"],
      content,
      buttons: [
        {
          action: "roll",
          label: "Atak",
          default: true,
          callback: async (_event, _button, dialog) => {
            const mod =
              Number(
                dialog.element.querySelector("input[name='modifier']").value,
              ) || 0;

            // 🔹 selected talents
            const checked = Array.from(
              dialog.element.querySelectorAll('input[name="stosuje"]:checked'),
            );

            const selectedItems = checked.map((input) => {
              const index = Number(input.dataset.id);
              return item[index];
            });

            const talentBonus = await bonusZtalentów(selectedItems);
            const wybranyAtrybut = dialog.element.querySelector(
              'select[name="attribute"]',
            );
            const wybranaUmiejka = dialog.element.querySelector(
              'select[name="skill"]',
            );
            const atrybutWartosc = Number(
              wybranyAtrybut.selectedOptions[0].value,
            );
            const umiejkaWartosc = Number(
              wybranaUmiejka.selectedOptions[0].value,
            );
            const wybranyAtrybutLabel =
              wybranyAtrybut.selectedOptions[0].dataset.label;
            const wybranaUmiejkaLabel =
              wybranaUmiejka.selectedOptions[0].dataset.label;
            const celnoscBroni = weapon?.system?.celnosc ?? 0;
            const basePool =
              atrybutWartosc +
              umiejkaWartosc +
              mod +
              talentBonus +
              celnoscBroni;
            const bonusDoObrazen =
              Number(dialog.element.querySelector(".bonusDoObrazen").value) ||
              0;
            const formula =
              adrenalina > 0
                ? `${basePool}dn + ${adrenalina}da`
                : `${basePool}dn`;
            let flavor = "Atakk";
            let forsowanie = true;
            if (maTelentBlokujacy || actor.type === "npc") {
              forsowanie = false;
            }
            const roll = new WiedzminRoll(
              formula,
              {},
              {
                adrenalina,
                flavor: flavor,
                forsowanie: forsowanie,
                atrubutLabel: wybranyAtrybutLabel,
                umiejkaLabel: wybranaUmiejkaLabel,
                actorID,
                item: selectedItems,
                type: "atak", // 🔥 IMPORTANT
                weaponId: weapon,
                weaponName: weapon.name,
                cel: cel,
                bonusDoObrazen: bonusDoObrazen,
              },
            );

            await roll.toMessage();
          },
        },
      ],
    }).render({ force: true });
  }

  static async parowanie({
    atrybutKey = "",
    atrybut = 0,
    umiejetnoscKey = "",
    umiejetnosc = 0,
    adrenalina,
    czymParujeszID = "",
    bonus = 0,
    modifier = 0,
    messageID = "",
    flavor = "",
    type = "parowanie",
    wybranetalenty = [],
    actorUUID = "",
  } = {}) {
    const bonusZTalentow = await bonusZtalentów(wybranetalenty);
    const actor = await fromUuid(actorUUID);
    let bron;
    if (czymParujeszID !== "reka") {
      bron = actor.items.get(czymParujeszID);
    }

    const bonusZBroni = bron?.system?.wartosc_efektu ?? bonus;
    const basePool =
      atrybut + umiejetnosc + modifier + bonusZTalentow + bonusZBroni;
    const formula =
      adrenalina > 0 ? `${basePool}dn + ${adrenalina}dn` : `${basePool}da`;
    const roll = new WiedzminRoll(
      formula,
      {},
      {
        adrenalina,
        flavor: flavor,
        atrubutLabel: "Siła",
        umiejkaLabel: "Walka Wręcz",
        actorID: actor.id,
        item: wybranetalenty,
        type: type,
        weaponId: bron?.id,
        weaponName: bron?.name || "Ręka",
        messageID: messageID,
      },
    );
    await roll.toMessage();
    return roll._successes;
  }

  static async unik({
    atrybutKey = "",
    atrybut = 0,
    umiejetnoscKey = "",
    umiejetnosc = 0,
    adrenalina = 0,
    czymJestesAtakowny = "",
    bonus = 0,
    modifier = 0,
    messageID = "",
    flavor = "",
    type = "unik",
    unikaszOstrzalu = false,
    wybranetalenty = [],
    actorUUID = "",
  } = {}) {
    const bonusZTalentow = await bonusZtalentów(wybranetalenty);
    const actor = await fromUuid(actorUUID);
    let modOstrzalu = 0;
    if (unikaszOstrzalu) {
      modOstrzalu = 6;
    }
    const basePool =
      atrybut + umiejetnosc + modifier + bonusZTalentow - bonus - modOstrzalu;
    const formula =
      adrenalina > 0 ? `${basePool}dn + ${adrenalina}da` : `${basePool}dn`;
    const roll = new WiedzminRoll(
      formula,
      {},
      {
        adrenalina,
        flavor: flavor,
        atrubutLabel: "Zręczność",
        umiejkaLabel: "Zwinność",
        actorID: actor.id,
        item: wybranetalenty,
        type: type,
        czymJestesAtakowny: czymJestesAtakowny,
        unikaszOstrzalu: unikaszOstrzalu,
        messageID: messageID,
      },
    );
    await roll.toMessage();
    return roll._successes;
  }

  static async rzucanieCzaru({
    attribute = 0,
    skill = 0,
    adrenalina = 0,
    atrubutLabel = "",
    umiejkaLabel = "",
    actorID = "",
    item = [],
    secondArtibute = "",
    atrybutKey = "",
    umiejkaKey = "",
    czarID = "",
    dostepnaMoc = "",
  } = {}) {
    const actor = await game.actors.get(actorID);
    const czar = actor.items.get(czarID);
    if (!czar) {
      ui.notifications.error("Nie znaleziono czaru u Postaci");
      return;
    }
    const forsowanie = false;
    const flavor = "Rzut ";
    const content = await foundry.applications.handlebars.renderTemplate(
      this.DIALOG_TEMPLATE_RZUCANIE_CZAROW,
      {
        mocPostaci: actor.system.punkty_mocy.value - czar.system.koszt.bazowy,
        mocZaklecia: czar.system.koszt.bazowy,
        attribute,
        skill,
        atrubutLabel,
        umiejkaLabel,
        adrenalina,
        item,
      },
    );
    const cel = game.user.targets;
    const dialog = new foundry.applications.api.DialogV2({
      window: { title: `Rzucasz Czar: ${czar.name}` },
      classes: ["wiedzmin-dialog", "atak"],
      content,
      buttons: [
        {
          action: "roll",
          label: "Rzuć",
          default: true,
          callback: async (_event, _button, dialog) => {
            const dodatkowaMoc = Number(
              dialog.element.querySelector(".dodatkowa-moc").value,
            );
            const mody = Number(
              dialog.element.querySelector('input[name="modifier"]').value,
            );
            const checked = Array.from(
              dialog.element.querySelectorAll('input[name="stosuje"]:checked'),
            );

            const selectedItems = checked.map((input) => {
              const index = Number(input.dataset.id);
              return item[index];
            });
            const dostepnaMoc =
              actor.system.punkty_mocy.value - czar.system.koszt.bazowy;
            const poziomMocy = actor.system.poziomMocy;
            let obrazeniaDlaRzucajacego = false;
            let iloscObrazen = 0;
            if (dodatkowaMoc !== 0) {
              obrazeniaDlaRzucajacego = true;
              switch (poziomMocy) {
                case "adept":
                  iloscObrazen = dodatkowaMoc - 1 < 0 ? 0 : dodatkowaMoc - 1;
                  break;
                case "mistrz":
                  iloscObrazen = dodatkowaMoc - 2 < 0 ? 0 : dodatkowaMoc - 2;
                  break;
                case "arcymistrz":
                  iloscObrazen = dodatkowaMoc - 3 < 0 ? 0 : dodatkowaMoc - 3;
                  break;
              }
            }
            const talentBonus = await bonusZtalentów(selectedItems);
            const basePool =
              attribute + skill + mody + talentBonus + dodatkowaMoc;
            const formula =
              adrenalina > 0
                ? `${basePool}dn + ${adrenalina}da`
                : `${basePool}dn`;
            const roll = new WiedzminRoll(
              formula,
              {},
              {
                adrenalina,
                flavor: flavor,
                forsowanie: forsowanie,
                atrubutLabel: atrubutLabel,
                umiejkaLabel: umiejkaLabel,
                actorID: actor.id,
                item: selectedItems,
                type: "czar",
                czarID: czarID,
                cel: cel,
                obrazeniaDlaRzucajacego: obrazeniaDlaRzucajacego,
                iloscObrazen: iloscObrazen,
                wydanaMoc: {
                  bazowa: czar.system.koszt.bazowy,
                  dodatkowaMoc: dodatkowaMoc,
                },
              },
            );
            await roll.toMessage();
            await actor.system.wydawaniePM(
              czar.system.koszt.bazowy,
              dodatkowaMoc,
            );
            if (obrazeniaDlaRzucajacego) {
              await actor.system.obrazeniaZCzaru(iloscObrazen);
            }
          },
        },
      ],
    });
    dialog._onRender = function () {
      const dostepnaMoc =
        actor.system.punkty_mocy.value - czar.system.koszt.bazowy;
      const wybranaMoc = this.element.querySelector(".dodatkowa-moc");

      wybranaMoc.addEventListener("change", (ev) => {
        const uzytaMoc = Number(ev.target.value);
        const obrazenia = uzytaMoc - dostepnaMoc;

        // sprawdz czy komunikat już istnieje
        let komunikat = this.element.querySelector(".moc-warning");

        if (uzytaMoc > dostepnaMoc) {
          // dodaj klasę
          wybranaMoc.classList.add("red");

          // jeśli nie istnieje → stwórz
          if (!komunikat) {
            komunikat = document.createElement("div");
            komunikat.classList.add("moc-warning");

            // wstaw POD inputem
            wybranaMoc.insertAdjacentElement("afterend", komunikat);
          }

          // aktualizuj tekst
          komunikat.innerHTML = `Masz za mało Mocy.<br>
        Osłabisz swoje ciało, zadasz sobie ${obrazenia} obrażeń!`;
        } else {
          // usuń klasę jeśli była
          wybranaMoc.classList.remove("red");

          // usuń komunikat jeśli istnieje
          if (komunikat) {
            komunikat.remove();
          }
        }
      });
    };
    dialog.render({ force: true });
  }
  /* -------------------------------------------- */
  /*  Evaluation Override (v13 style)             */
  /* -------------------------------------------- */

  async evaluate(options = {}) {
    await super.evaluate(options);
    this._analyze();
    return this;
  }

  /* -------------------------------------------- */
  /*  Dice Analysis                               */
  /* -------------------------------------------- */

  _analyze() {
    const diceTerms = this.terms.filter((t) => t instanceof DiceTerm);

    const normalTerm = diceTerms[0];
    const adrenalinaTerm = diceTerms[1];

    let successes = 0;
    let pech = false;

    // NORMAL DICE
    if (normalTerm) {
      for (const r of normalTerm.results) {
        if (r.active && r.result === 6) successes++;
      }
    }

    // ADRENALINA DICE
    if (adrenalinaTerm) {
      for (const r of adrenalinaTerm.results) {
        if (!r.active) continue;

        if (r.result === 6) successes++;
        if (r.result === 1) pech = true;
      }
    }

    if (
      this.options.oldsucesses !== 0 &&
      this.options.oldsucesses !== undefined
    ) {
      successes += this.options.oldsucesses;
    }
    this._normalTerm = normalTerm;
    this._adrenalinaTerm = adrenalinaTerm;

    this._successes = successes;
    this._extraSuccesses = Math.max(0, successes - 1);
    this._pech = pech;
    if (this.options.type === "ammo") {
      const normalTerm = this._normalTerm;

      let utrataAmunicji = false;

      if (normalTerm) {
        utrataAmunicji = normalTerm.results.some(
          (r) => r.active && r.result === 1,
        );
      }

      this._utrataAmunicji = utrataAmunicji;
    }
  }

  /* -------------------------------------------- */
  /*  Getters                                     */
  /* -------------------------------------------- */

  get successes() {
    return this._successes ?? 0;
  }

  get extraSuccesses() {
    return this._extraSuccesses ?? 0;
  }

  get pech() {
    return this._pech ?? false;
  }

  get isSuccess() {
    return this.successes > 0;
  }
  get utrataAmunicji() {
    return this._utrataAmunicji ?? false;
  }

  /* -------------------------------------------- */
  /*  Chat Data Builder                           */
  /* -------------------------------------------- */

  _buildDicePart(term, type) {
    if (!term) return {};

    const rolls = term.results
      .map((roll) => ({
        ...roll,
        classes:
          roll.result === 6
            ? "max"
            : roll.result === 1 && type === "adrenalina"
              ? "min"
              : "",
      }))
      .sort((a, b) => b.result - a.result); // malejąco

    return { type, rolls };
  }

  async _prepareChatData(flavor, options) {
    // ensure analysis ran (evaluate already does it, but safe)
    if (!this._successes && this._successes !== 0) {
      this._analyze();
    }
    let forsowanie = this.options.forsowanie ?? false;
    let formula = this._formula;

    if (options.newFormula) {
      formula = options.newFormula;
    }

    let extraSuccesses = this.extraSuccesses;

    let umiejkaLabel = this.options.umiejkaLabel;
    const actor = await game.actors.get(this.options.actorID);
    let fach = "";
    if (actor.type !== "npc") {
      fach = game.i18n.localize(
        wiedzmin_yze.config.fachy[actor.system.specjalizacjaFach].label,
      );
    }
    if (this.options.umiejkaKey === "fach" && !umiejkaLabel.includes(fach)) {
      umiejkaLabel += " " + fach;
    }
    const itemsUuid = [];
    this.options?.item?.forEach((item) => {
      itemsUuid.push({ uuid: item.uuid, name: item.name });
    });
    let remainingAmmo = 0;
    if (this.options.type === "ammo") {
      const weapon = actor.items.get(this.options.weaponId);

      const zapasAmunicji = weapon.system.zapasAmunicji;

      remainingAmmo = Math.max(
        zapasAmunicji - (this.utrataAmunicji ? 1 : 0),
        0,
      );
    }
    const cele = this.options?.cel
      ? Array.from(this.options.cel).map((target) => {
          const token = canvas.tokens.get(target.id);
          return {
            name: token.name,
            id: target.id,
            img: token.document.texture.src,
            obrona: 0,
          };
        })
      : [];
    let czymJestesAtakowany = "";
    if (this.options?.czymJestesAtakowny) {
      switch (this.options?.czymJestesAtakowny) {
        case "brak":
          czymJestesAtakowany = "Bez broni";
          break;
        case "bron-zwyka":
          czymJestesAtakowany = "Broń krótka/Pazury";
          break;
        case "bron-dluga":
          czymJestesAtakowany = "Broń długa/Wielkie Pazury";
          break;
      }
    }
    if (this.options?.unikaszOstrzalu) {
      czymJestesAtakowany = "Unikasz ostrzału";
    }
    let czar;
    if (this.options?.czarID) {
      czar = await actor.items.get(this.options?.czarID);
    }
    return {
      actorType: actor.type,
      formula: formula,
      total: this.total,
      flavor: flavor ?? this.options.flavor,
      forsowanie: this.options?.forsowanie ?? false,
      umiejkaLabel: umiejkaLabel,
      atrubutLabel: this.options.atrubutLabel,
      umiejkaKey: this.options.umiejkaKey,
      atrybutKey: this.options.atrybutKey,
      successes: this.successes,
      extraSuccesses: extraSuccesses,
      pech: this.pech,
      isSuccess: this.isSuccess,
      forsowac: forsowanie,
      actorID: this.options.actorID,
      normalDice: this._buildDicePart(this._normalTerm, "normal"),
      adrenalinaDice: this._buildDicePart(this._adrenalinaTerm, "adrenalina"),
      iloscPrzerzuconych: this.options?.iloscPrzerzuconych,
      item: itemsUuid,
      zrodlo: this.options?.zrodlo,
      wielkosc: this.options?.wielkosc,
      type: this.options?.type,
      remainingAmmo: remainingAmmo,
      utrataAmunicji: this.utrataAmunicji,
      cel: cele,
      bron: this.options?.weaponName,
      bronId: this.options?.weaponId,
      bonusDoObrazen: this.options?.bonusDoObrazen,
      messageID: this.options?.messageID,
      czymJestesAtakowany: czymJestesAtakowany,
      czar: czar,
      obrazeniaDlaRzucajacego: this.options?.obrazeniaDlaRzucajacego,
      iloscObrazen: this.options?.iloscObrazen,
      wydanaMoc: this.options?.wydanaMoc,
    };
  }

  /* -------------------------------------------- */
  /*  Rendering                                   */
  /* -------------------------------------------- */

  async render({ flavor, options = {} } = {}) {
    if (!this._evaluated) await this.evaluate();
    let template = "";

    switch (options.type) {
      case "czerpanie":
        template = this.constructor.CHAT_CZERPANIE;
        break;
      case "ammo":
        template =
          "systems/wiedzmin_yze/templates/chat/wiedzmin-sprawdzenieAmo.hbs";
        break;
      case "atak":
        template = this.constructor.CHAT_TEMPLATE_ATAK_BRONI;
        break;
      case "unik":
        template = this.constructor.CHAT_TEMPLATE_UNIKI;
        break;
      case "czar":
        template = this.constructor.CHAT_TEMPLATE_CZAR;
        break;
      default:
        template = this.constructor.CHAT_TEMPLATE;
    }
    const data = await this._prepareChatData(flavor, options);
    const content = await foundry.applications.handlebars.renderTemplate(
      template,
      data,
    );
    return { content, data };
  }

  /* -------------------------------------------- */
  /*  Chat Message Creation                       */
  /* -------------------------------------------- */

  async toMessage(messageData = {}, options = {}) {
    const data = await this.render({
      flavor: this.options.flavor,
      options: this.options,
    });
    const message = await ChatMessage.create(
      {
        system: data.data,
        content: data.content,
        rolls: [this],
        ...messageData,
      },
      options,
    );

    return { message, utrataAmunicji: this.utrataAmunicji };
  }
}

async function bonusZtalentów(item) {
  let bonusZTalentow = 0;
  item.forEach((telent) => {
    if (telent.system.bonu !== 0) {
      bonusZTalentow += telent.system.bonu;
    }
  });
  return bonusZTalentow;
}
