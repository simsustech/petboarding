import type { Language } from './index.js'

const lang: Language = {
  isoName: 'nl',
  edit: 'Wijzigen',
  cancel: 'Annuleren',
  close: 'Sluiten',
  undo: 'Ongedaan maken',
  serverError: 'Er ging iets fout...',
  search: 'Zoeken...',
  open: 'Openen',
  goTo: 'Ga naar',
  administrator: 'Administrator',
  employee: 'Medewerker',
  dayOverview: 'Dag overzicht',
  customers: 'Klanten',
  customersPage: {
    title: 'Klanten'
  },
  labels: 'Labels',
  tbd: 'n.o.t.k.',
  pricesSubjectToChange: 'Prijzen onder voorbehoud.',
  welcome: 'Welkom',
  privacyPolicy: 'Privacy verklaring',
  404: 'Oeps, deze pagina is niet beschikbaar...',
  goHome: 'Ga naar home page',
  updateAvailable: 'Er is een update beschikbaar.',
  refresh: 'Vernieuwen',
  boarding: 'Pension',
  update: 'Update',
  page: 'Pagina',
  print: 'Afdrukken',
  next: 'Volgende',
  previous: 'Vorige',
  more: 'Meer',
  yes: 'Ja',
  no: 'Nee',
  today: 'Vandaag',
  delete: 'Verwijderen',
  documentation: 'Documentatie',
  add: 'Toevoegen',
  darkMode: 'Donkere modus',
  moreOptions: 'Meer opties',
  language: 'Taal',
  termsAndConditions: 'Algemene voorwaarden',
  redirecting: 'Omleiden',
  redirectFailed: 'We konden het inloggen niet voltooien.',
  announce: {
    saved: 'Opgeslagen',
    created: 'Aangemaakt',
    deleted: 'Verwijderd',
    cancelled: 'Geannuleerd',
    results: (count: number) => `${count} resultaten`,
    discardTitle: 'Wijzigingen weggooien?',
    discardBody:
      'Dit formulier heeft niet-opgeslagen wijzigingen. Sluiten betekent ze verliezen.',
    discard: 'Weggooien',
    keepEditing: 'Verder bewerken'
  },
  account: {
    pets: 'Huisdieren',
    bookings: 'Boekingen',
    title: 'Account',
    fields: {
      email: 'Email',
      verified: 'Geverifieerd',
      roles: 'Rollen',
      name: 'Naam'
    },
    roles: {
      administrator: 'Administrator',
      employee: 'Medewerker',
      intern: 'Stagair',
      manager: 'Manager'
    },
    messages: {
      addRole: 'Rol toevoegen',
      removeRole: 'Rol verwijderen',
      changeEmailAddress: 'Wijzig email adres',
      changePassword: 'Wachtwoord wijzigen',
      signIn: 'Inloggen',
      signInIntro:
        'Uw emailadres en wachtwoord horen bij deze login, niet bij uw verblijf.',
      boarding: 'Uw verblijf',
      boardingIntro:
        'De gegevens van u, uw huisdieren, uw boekingen en uw dagopvang.',
      openBoarding: 'Mijn account openen',
      signOut: 'Uitloggen'
    },
    overview: {
      details: 'Uw gegevens',
      detailsEmpty: 'We hebben uw gegevens nog niet.',
      addDetails: 'Gegevens toevoegen',
      editDetails: 'Gegevens wijzigen',
      pets: 'Uw huisdieren',
      petsEmpty: 'U heeft ons nog geen huisdier gegeven.',
      addPet: 'Huisdier toevoegen',
      managePets: 'Huisdieren beheren',
      nextStay: 'Volgend verblijf',
      noStay: 'Nog niets geboekt.',
      bookStay: 'Verblijf boeken',
      allBookings: 'Alle boekingen',
      daycare: 'Dagopvang',
      nextDaycare: 'Volgende dagopvang',
      noDaycare: 'Geen dagopvang geboekt.',
      manageDaycare: 'Dagopvang beheren',
      contactPeople: 'Contactpersonen',
      contactPeopleEmpty: 'We hebben niemand om te bellen in een noodgeval.',
      manageContactPeople: 'Contactpersonen beheren',
      staysFrom: 'van',
      staysUntil: 'tot',
      waitingForApproval: 'Wacht op goedkeuring',
      addDaycare: 'Dagopvang toevoegen',
      telephone: 'Telefoon'
    }
  },
  agenda: {
    title: 'Agenda',
    day: 'Dag',
    week: 'Week',
    empty: 'Geen boekingen of dagopvang deze week.',
    emptyDay: 'Geen boekingen of dagopvang deze dag.',
    swipeHint: 'Veeg om de rest van de week te zien.',
    legend: 'Legenda',
    stay: 'Verblijf'
  },
  availability: {
    selectDates: 'Kies aankomst en vertrek',
    title: 'Beschikbaarheid',
    messages: {
      doesNotApplyToApprovedBookings:
        'Dit is niet van toepassing op reeds goedgekeurde reserveringen!',
      addBooking: 'Een reservering toevoegen kan in uw account.'
    }
  },
  configuration: {
    title: 'Configuratie',
    loading: 'Configuratie laden',
    errorLoading:
      'Er is een fout opgetreden bij het laden van de configuratie.',
    periods: 'Periodes',
    emailTemplates: 'Email sjablonen',
    openingTimes: 'Openingstijden',
    integrations: 'Integraties',
    documents: 'Documenten'
  },
  customer: {
    title: 'Klantgegevens',
    addTitle: 'Klant toevoegen',
    customer: 'Klant',
    fields: {
      gender: 'Geslacht',
      firstName: 'Voornaam',
      lastName: 'Achternaam',
      postalCode: 'Postcode',
      address: 'Adres',
      city: 'Woonplaats',
      telephoneNumber: 'Telefoonnummer',
      veterinarian: 'Dierenarts',
      comments: 'Opmerkingen'
    },
    validations: {
      fieldRequired: 'Veld is vereist'
    },
    messages: {
      addressAdminOnly: 'Adres en plaats zijn alleen voor de administrator.',
      selectCustomer: 'Selecteer eerst een klant.'
    }
  },
  contactPerson: {
    title: 'Contactpersonen',
    addTitle: 'Contactpersoon toevoegen',
    fields: {
      firstName: 'Voornaam',
      lastName: 'Achternaam',
      telephoneNumber: 'Telefoonnummer'
    },
    validations: {
      fieldRequired: 'Veld is vereist'
    },
    messages: {
      addCustomerDetails: 'Vul a.u.b. eerst uw klantgegevens in.',
      edit: 'Contactpersoon bewerken',
      delete: 'Contactpersoon verwijderen',
      deleteConfirm: (name) =>
        `{0} verwijderen? Dit kan niet worden teruggedraaid.`.replace(
          '{0}',
          name
        )
    }
  },
  pet: {
    editTitle: 'Dier bewerken',
    addTitle: 'Dier toevoegen',
    title: 'Huisdieren',
    fields: {
      species: 'Soort',
      name: 'Naam',
      gender: 'Geslacht',
      breed: 'Ras',
      sterilized: 'Gesteriliseerd',
      category: 'Categorie',
      chemicalSterilizationDate: 'Chemische sterilisatie datum',
      chipNumber: 'Chip nummer',
      birthDate: 'Geboortedatum',
      color: 'Kleur',
      medicines: 'Medicijnen',
      food: 'Voer',
      weight: 'Gewicht',
      deceased: 'Overleden',
      particularities: 'Bijzonderheden',
      comments: 'Opmerkingen',
      insured: 'Huisdierverzekering'
    },
    species: {
      dog: 'Hond',
      cat: 'Kat'
    },
    genders: {
      male: 'Mannelijk',
      female: 'Vrouwelijk',
      other: 'Anders'
    },
    vaccination: {
      title: 'Vaccinaties',
      expirationDate: 'Verloopdatum',
      expired: 'Verlopen',
      missingVaccinations: 'Ontbrekende vaccinaties',
      dog: {
        smallCocktail: 'Kleine cocktail',
        largeCocktail: 'Grote cocktail',
        cocktail: 'Cocktail'
      },
      types: {
        kennelcough: 'Kennelhoest',
        parvo: 'Parvo',
        hepatitis: 'Hepatitis',
        distemper: 'Distemper',
        leptospirosis: 'Leptospirosis',
        rabies: 'Hondsdolheid',
        panleukopenia: 'Kattenziekte',
        rhinotracheitis: 'Rhinotracheitis',
        caliciviruses: 'Calicivirus',
        leukemia: 'Kattenleukemie'
      }
    },
    validations: {
      fieldRequired: 'Veld is vereist'
    },
    messages: {
      medicinesGiven: 'Medicatie toegediend',
      medicinesNone: 'Geen medicatie',
      addCustomerDetails: 'Vul a.u.b. eerst uw klantgegevens in..',
      addContactPeople: 'Voeg a.u.b. eerst een contact persoon toe',
      chemicalSterilizationDate:
        'Wanneer uw huisdier chemisch is gesteriliseerd, vul dan a.u.b. de datum in wanneer dit is gebeurd.',
      noCategoryAssigned: 'Er is nog geen categorie toegewezen.',
      isChemicallySterilized: 'Huisdier is chemisch gesteriliseerd.',
      showVaccinations: 'Toon vaccinaties',
      vaccinationsMissing:
        'Huisdier heeft niet alle verplichte vaccinaties. Neem contact op met uw dierenarts en vergeet niet het paspoort van uw huisdier mee te nemen.',
      delete:
        'Weet u zeker dat u het volgende huisdier wilt verwijderen? Type hieronder de naam van het huisdier om te bevestigen.',
      foodMoreThanTwoTimesADay: 'Meer dan twee maaltijden per dag.',
      hasMedication: 'Heeft medicatie'
    },
    labels: {
      open: 'Open huisdier.'
    },
    food: {
      fields: {
        timesADay: 'Aantal keer per dag',
        amount: 'Hoeveelheid',
        amountUnit: 'Eenheid',
        kind: 'Soort'
      },
      unit: {
        gram: 'gr',
        pieces: 'st.'
      }
    },
    relations: {
      relations: 'Relaties met andere dieren'
    },
    alerts: {
      title: 'Waarschuwingen',
      condition: 'Conditie',
      startDate: 'Start datum',
      endDate: 'Eind datum',
      addAlert: 'Waarschuwing toevoegen',
      inHeat: 'Loops',
      needsRest: 'Rust nodig',
      aggressive: 'Aanvallend',
      diabetic: 'Diabetisch',
      since: 'Sinds',
      until: 'Tot',
      ongoing: 'Doorlopend',
      editAlert: 'Waarschuwing aanpassen',
      deleteAlert: 'Waarschuwing verwijderen',
      endBeforeStart: 'De eind datum mag niet voor de start datum liggen'
    }
  },
  booking: {
    title: 'Reserveringen',
    addTitle: 'Boeking opnemen',
    booking: 'Reservering',
    from: 'vanaf',
    until: 'tot en met',
    days: 'dagen',
    history: 'Geschiedenis',
    arrivals: 'Aankomst',
    departures: 'Vertrek',
    labels: {
      addBooking: 'Reservering toevoegen'
    },
    costs: {
      title: 'Kosten',
      name: 'Naam',
      price: 'Prijs',
      quantity: 'Hoeveelheid',
      discount: 'Korting',
      total: 'Totaal',
      subtotal: 'Subtotaal',
      vat: 'BTW',
      downPayment: 'Vereist aanbetaling',
      paid: 'Betaald tot nu toe'
    },
    status: {
      pending: 'Wacht op goedkeuring.',
      approved: 'Goedgekeurd.',
      canceled: 'Geannuleerd.',
      canceledoutsideperiod: 'Geannuleerd buiten annuleringstermijn.',
      rejected: 'Geweigerd.',
      standby: 'Reserve lijst.',
      awaitingdownpayment: 'In afwachting van aanbetaling.'
    },
    fields: {
      startDate: 'Datum brengen',
      endDate: 'Datum halen',
      startTime: 'Tijd brengen',
      endTime: 'Tijd halen',
      pets: 'Huisdieren',
      comments: 'Opmerkingen',
      orderId: 'Order',
      status: 'Status',
      services: 'Diensten'
    },
    messages: {
      addPets: 'Voeg a.u.b. eerst één of meerdere huisdieren toe.',
      termsAndConditions: 'Ik ga akkoord met de algemene voorwaarden.',
      viewTermsAndConditions:
        'Klik hier om de algemene voorwaarden in te zien.',
      cancelationReason:
        'Geef a.u.b. de reden voor het annuleren van de reservering.',
      openCustomer: 'Open klantgegevens',
      openBooking: 'Reservering openen',
      openPets: 'Huisdieren openen',
      isDoubleBooked:
        'Deze reservering overlapt met een andere reservering of dagopvang.',
      cancelDoubleBookings:
        'Voorkom onnodige kosten en annuleer de overlappende datums.',
      settleCancelation:
        'Weet u zeker dat u de annulering van de volgende reservering wilt afhandelen?',
      bookingModified: 'Reservering is gewijzigd.',
      changeDaycareToBooking:
        'Als u een dagopvang afspraak wenst te veranderen in een overnachting, annuleer dan eerst de dagopvang afspraak en plaats dan een reservering.',
      editBooking:
        'Klik op een reservering om deze uit te klappen en de datums te wijzigen of te annuleren.',
      upcomingBookings: 'Komende reserveringen',
      inHouse: 'Nu aanwezig',
      endedBookings: 'Afgelopen',
      cancelledBookings: 'Geannuleerd',
      otherBookings: 'Overige reserveringen',
      noUpcomingBookings: 'Geen komende reserveringen.',
      overlapsWithUnavailablePeriod:
        'Reservering overlapt mogelijk met een drukke periode. Let op uw bevestigings email.',
      openInvoice: 'Open rekening of factuur.',
      invoicePaid: 'Volledig betaald',
      invoiceOpen: (amount) => `Nog ${amount} te betalen`,
      invoiceRefund: (amount) => `${amount} terug te betalen`,
      invoiceSynchronized:
        'Kosten van rekening of factuur zijn gesynchroniseerd.',
      submitted:
        'Uw reservering is verstuurd. U krijgt een bevestiging per email. Als een aanbetaling is vereist, volg dan a.u.b. de instructies in de email.',
      skipDownPayment: 'Aanbetaling overslaan',
      unpaidBookings: (days) =>
        `Niet betaalde reserveringen van afgelopen ${days} dagen.`,
      approvedAfterDownPayment:
        'Wanneer een aanbetaling is vereist zal ik deze uitsluitend voldoen volgens de instructies in de bevestigingsemail.'
    },
    helpers: {
      status: {
        pending: 'Reservering wacht op goedkeuring.',
        approved: 'Reservering is goedgekeurd.',
        canceled: 'Reservering is geannuleerd.',
        canceledoutsideperiod:
          'Reservering is geannuleerd buiten de annuleringstermijn.',
        rejected: 'Reservering is geweigerd.',
        standby: 'Uw reservering staat op de reserve lijst.',
        awaitingdownpayment: 'In afwachting van de aanbetaling.'
      }
    },
    replies: {
      approve: 'Reservering goedkeuren',
      reject: 'Reservering weigeren',
      standby: 'Reservering op reservelijst plaatsen',
      reply: 'Reactie op reservering',
      cancel: 'Reservering annuleren',
      settleCancelation: 'Annulering afhandelen'
    },
    validations: {
      fieldRequired: 'Veld is vereist',
      termsAndConditions:
        'U dient akkoord te gaan met de algemene voorwaarden.',
      approvedAfterDownPayment: 'U dient akkoord te gaan.'
    }
  },
  bookings: {
    title: 'Reserveringen pension'
  },
  service: {
    title: 'Diensten',
    fields: {
      name: 'Naam',
      description: 'Omschrijving',
      type: 'Type',
      listPrice: 'Prijs',
      price: 'Prijs',
      comments: 'Opmerkingen',
      hidden: 'Verborgen',
      disabled: 'Uitgeschakeld'
    },
    type: {
      appointment: 'Afspraak',
      surcharge: 'Toeslag'
    },
    helpers: {
      priceHint:
        'Laat de prijs op 0 om deze vast te stellen wanneer de dienst gebruikt wordt.',
      hiddenHint: 'Verberg de dienst voor klanten.'
    },
    messages: {
      verifyDeletion: 'Weet u zeker dat u de volgende dienst wilt verwijderen?'
    }
  },
  daycare: {
    title: 'Dagopvang',
    daycare: 'Dagopvang',
    calendar: 'Kalender',
    fields: {
      status: 'Status'
    },
    labels: {
      addDaycare: 'Dagopvang toevoegen',
      selectedDates: 'Geselecteerde dagen',
      upcomingDates: 'Komende datums'
    },
    messages: {
      addPets: 'Voeg a.u.b. eerst één of meerdere huisdieren toe.',
      cancelSelected: 'Annuleer geselecteerde datums',
      verifyCancelation:
        'Weet u zeker dat u de volgende datums wilt annuleren?',
      verifyApproval: 'Weet u zeker dat u de volgende datums wilt goedkeuren?',
      verifyRejection: 'Weet u zeker dat u de volgende datums wilt weigeren?',
      verifyStandby:
        'Weet u zeker dat u de volgende datums op de reserve lijst wil plaatsen?',
      submitted:
        'De datums zijn verstuurd. Controleer de status op deze pagina, u ontvang geen email.',
      openPets: 'Huisdieren openen',
      selectDaysHint:
        'Klik op een dag om deze te selecteren. Gebruik de maandknoppen om naar een andere maand te gaan.',
      selectDateForDaycare: 'Voeg deze datum toe aan de dagopvang aanvraag.',
      selectPlusToAdd: 'Kies het plusje om datums toe te voegen.',
      datesInMonth: (n: number) => (n === 1 ? '1 datum' : `${n} datums`),
      noUpcomingDates: 'Nog geen dagopvang datums gepland.',
      cancelDate: 'Deze datum annuleren',
      clickDateToSelect: 'Klik op een datum om te selecteren.',
      selectPetToStart: 'Selecteer hierboven een huisdier om datums te kiezen.',
      selectedDatesCount: (n: number) =>
        n === 1 ? '1 datum geselecteerd' : `${n} datums geselecteerd`,
      datesAdded: 'Dagopvang datums toegevoegd',
      datesAddedSummary: (n: number, pets: string) =>
        n === 1
          ? `1 dagopvang datum is toegevoegd voor ${pets}.`
          : `${n} dagopvang datums zijn toegevoegd voor ${pets}.`,
      datesSelected: 'datums geselecteerd'
    },
    replies: {
      approve: 'Datumns goedkeuren',
      reject: 'Datums weigeren',
      standby: 'Datums op reserve lijst'
    },
    status: {
      pending: 'Wacht op goedkeuring.',
      approved: 'Goedgekeurd.',
      canceled: 'Geannuleerd.',
      rejected: 'Geweigerd.',
      standby: 'Reserve lijst'
    }
  },
  occupancy: {
    title: 'Bezetting',
    labels: {
      date: 'Datum'
    },
    byBuilding: (date: string) => `Per gebouw op ${date}`,
    unassigned: 'Geen kennel toegewezen',
    nobody: 'Op die dag verblijft hier niemand.'
  },
  openingTime: {
    fields: {
      name: 'Naam',
      startDayCounted: 'Start dag geteld',
      endDayCounted: 'Eind dag geteld',
      daysOfWeek: 'Dagen van de week',
      unavailableHolidays: 'Onbeschikbare feestdagen',
      startTime: 'Start tijd',
      endTime: 'Eind tijd',
      disabled: 'Uitgeschakeld',
      type: 'Type'
    },
    type: {
      all: 'Alle',
      arrival: 'Aankomst',
      departure: 'Vertrek'
    },
    helpers: {
      dayCountedHint:
        'Factor met welke de prijs per dag wordt vermenigvuldigt.',
      daysCountedMessage:
        'De dagen geteld voor een reservering zijn alle kalender dagen tussen de start- en eeinddatum plus de getelde start- en einddag. Als u alleen de nachten wil berekenen, vul dan alleen voor start dag geteld 1 in.'
    },
    messages: {
      verifyDeletion:
        'Weet u zeker dat u de volgende openingstijd wilt verwijderen?',
      noOpeningTimesOnSelectedDate:
        'Geen openingstijden op geselecteerde datum.'
    }
  },
  period: {
    title: 'Periodes',
    fields: {
      startDate: 'Start datum',
      endDate: 'Eind datum',
      type: 'Type',
      comments: 'Opmerkingen',
      minimumRatingForException: 'Minimale beoordeling voor uitzonderingen'
    },
    type: {
      unavailableforall: 'Niet langer beschikbaar.',
      unavailableforbookings: 'Niet langer beschikbaar voor reserveringen',
      unavailablefordaycare: 'Niet langer beschikbaar voor dagopvang'
    },
    messages: {
      verifyDeletion: 'Weet u zeker dat u de volgende periode wilt verwijderen?'
    }
  },
  vacation: {
    title: 'Vakanties',
    fields: {
      name: 'Naam',
      startDate: 'Start datum',
      endDate: 'Eind datum',
      surchargePerDay: 'Toeslag per dag'
    },
    messages: {
      verifyDeletion:
        'Weet u zeker dat u de volgende vakantie wilt verwijderen?'
    }
  },
  announcement: {
    title: 'Aankondigingen',
    fields: {
      title: 'Titel',
      message: 'Bericht',
      type: 'Type',
      expirationDate: 'Verloopdatum'
    },
    type: {
      general: 'Algemeen',
      important: 'Belangrijk',
      priority: 'Prioriteit',
      urgent: 'Urgent'
    },
    messages: {
      verifyDeletion:
        'Weet u zeker dat u de volgende aankondiging wilt verwijderen?',
      none: 'Momenteel geen aankondigingen.'
    }
  },
  category: {
    title: 'Categorieën',
    fields: {
      species: 'Soort',
      order: 'Volgorde',
      name: 'Naam',
      price: 'Prijs',
      productId: 'Product ID'
    },
    helpers: {
      productIdHint: 'Het product ID in uw e-commerce applicatie.',
      orderHint:
        'De volgorde waarin de categorie in een lijst wordt weergegeven.'
    },
    messages: {
      verifyDeletion:
        'Weet u zeker dat u de volgende categorie wilt verwijderen?'
    }
  },
  categoryPrice: {
    fields: {
      date: 'Datum',
      listPrice: 'Prijs',
      expirationDate: 'Vervaldatum'
    },
    labels: {
      addPrice: 'Prijs toevoegen'
    },
    messages: {
      verifyDeletion:
        'Weet u zeker dat u de volgende categorie prijs wilt verwijderen?'
    }
  },
  information: {
    title: 'Informatie',
    messages: {
      termsAndConditions:
        'Zorg ervoor dat u op de hoogte bent van de algemene voorwaarden.',
      openingTimes:
        'Kom a.u.b. op de tijd zoals aangegeven in uw reservering. Bent u verhinderd? Laat dit dan op tijd weten.',
      petHealth:
        'Zorg ervoor dat uw hond in goede gezondheid verkeerd, ontwormd en ontvlooid is en alle verplichte vaccinaties heeft.',
      vaccinations:
        'Vergeet niet om het vaccinatie bewijs mee te nemen (het paspoort van uw huisdier)!',
      missingVaccinations:
        'Uit onze gegevens blijkt dat uw huisdier(en) niet alle verplichte vaccinaties heeft of dat deze binnenkort verlopen. We willen u vriendelijk verzoeken dit te controleren en te zorgen dat het in orde is voor de volgende reservering.'
    }
  },
  daycareSubscription: {
    title: 'Dagopvang abonnementen',
    fields: {
      description: 'Omschrijving',
      numberOfDays: 'Aantal dagen',
      validityPeriod: 'Geldigheidsduur',
      listPrice: 'Prijs',
      expirationDate: 'Vervaldatum'
    },
    labels: {
      year: 'Jaar',
      years: 'Jaren',
      month: 'Maand',
      months: 'Maanden',

      day: 'Dag',
      days: 'Dagen'
    },
    messages: {
      verifyDeletion:
        'Weet u zeker dat u de volgende dagopvang abonnement wilt verwijderen?',
      addDaycareSubscriptionNotification:
        'Als u dagopvang abonnementen toevoegt moeten klanten eerst een abonnement afnemen voordat zij nieuwe datums kunnen indienen.',
      noActiveSubscriptions:
        'U heeft momenteel geen actieve dagopvang abonnementen.'
    }
  },
  customerDaycareSubscription: {
    title: 'Dagopvang abonnementen',
    fields: {
      effectiveDate: 'Ingangsdatum',
      validityPeriod: 'Geldigheidsduur'
    },
    labels: {
      overview: 'Overzicht',
      purchase: 'Kopen',
      purchaseSubscription: 'Abonnement kopen',
      checkout: 'Afrekenen',
      showAll: 'Toon alle',
      edit: 'Bewerken',
      expired: 'Verlopen'
    },
    helpers: {
      status: {
        paid: 'Betaald — deze dagen worden door dit abonnement gedekt.',
        open: 'Betaling open — dit abonnement is nog niet te gebruiken.',
        canceled: 'Geannuleerd — dit abonnement dekt geen dagen meer.'
      }
    },
    messages: {
      daycareSubscriptionRequired:
        'U dient een dagopvang abonnement af te nemen voordat u dagopvang datums kunt invullen.',
      remainingDays: 'Resterende dagen',
      noRemainingDays:
        'U heeft alle dagen gebruikt. Verzend de geselecteerde datums en koop vervolgens een nieuw dagopvang abonnement om de resterende datums in te vullen.',
      noActiveSubscriptions:
        'Nog geen dagopvang abonnement. Koop er hierboven een en kies daarna de dagen in de kalender.'
    }
  },
  errors: {
    invalid_type: ({
      path,
      expected,
      received
    }: {
      path: string
      expected?: string
      received?: string
    }) =>
      `Ongeldig type in ${path}. ${
        expected && received
          ? `Verwacht ${expected}, ontvangen ${received}.`
          : ''
      }`
  },
  building: {
    title: 'Gebouwen',
    building: 'Gebouw',
    fields: {
      name: 'Naam',
      location: 'Locatie',
      description: 'Omschrijving',
      order: 'Volgorde'
    },
    helpers: {
      orderHint: 'De volgorde waarin het gebouw in een lijst wordt weergegeven.'
    },
    messages: {
      verifyDeletion: 'Weet u zeker dat u het volgende gebouw wilt verwijderen?'
    }
  },
  kennel: {
    title: 'Kennels',
    kennel: 'Kennel',
    fields: {
      name: 'Naam',
      description: 'Omschrijving',
      order: 'Volgorde',
      capacity: 'Capaciteit',
      building: 'Gebouw'
    },
    helpers: {
      orderHint: 'De volgorde waarin de kennel in een lijst wordt weergegeven.'
    },
    messages: {
      verifyDeletion: 'Weet u zeker dat u de volgende kennel wilt verwijderen?'
    }
  },
  kennellayout: {
    title: 'Kennel indeling',
    labels: {
      date: 'Datum',
      today: 'Vandaag',
      tomorrow: 'Morgen',
      print: 'Afdrukken'
    },
    dialog: {
      waitlist: 'Wachtlijst',
      back: 'Terug',
      placeTitle: 'Plaats {pet}',
      rating: '{n} · {band}',
      ratingBands: {
        poor: 'Slecht',
        fair: 'Matig',
        ok: 'Redelijk',
        good: 'Goed',
        great: 'Uitstekend'
      },
      legend:
        'Compatibiliteit met de huisdieren die al in een kennel staan:  {poor} (1-2) · {fair} (3-4) · {ok} (5-6) · {good} (7-8) · {great} (9-10)',
      free: 'Vrij',
      freeSummary: '{free} van {total} vrij',
      noKennels: 'Geen kennels in dit gebouw.',
      noBuildings: 'Nog geen gebouwen.',
      assignDone: '{pet} geplaatst in {kennel}.',
      assignFailed: 'Kon dit huisdier niet plaatsen. Er is niets gewijzigd.'
    },
    messages: {
      selectKennel:
        'Klik op een huisdier en kies daarna een kennel of de wachtlijst.',
      nobodyWaiting: 'Geen dieren in de wachtrij.'
    }
  },
  financial: {
    noUnpaidBookings: 'Geen openstaande boekingen in de afgelopen 90 dagen.',
    withInvoices: 'Reserveringen met een factuur',
    title: 'Financieel',
    total: 'Totaal',
    payment: {
      amountDue: 'Te betalen',
      amountPaid: 'Betaald',
      amountRefunded: 'Terugbetaald'
    }
  },
  dashboard: {
    account: {
      menu: {
        title: 'Snelmenu',
        editCustomer: 'Ik wil mijn persoonlijke gegevens wijzigen.',
        editContactPeople: 'Ik wil mijn contactpersonen wijzigen.',
        editPets: 'Ik wil de informatie van mijn huisdier(en) wijzigen.',
        addOrViewBooking:
          'Ik wil een reservering toevoegen, wijzigen of bekijken.',
        addOrViewDaycareDates:
          'Ik wil dagopvang datums toevoegen, annuleren of bekijken.'
      }
    }
  },
  // De planning van de dag: het eigen bord van het team voor één dag, geen doorlopende lijst.
  plan: {
    title: 'Planning van de dag',
    empty: 'Voor deze dag is nog niets gepland.',
    mine: 'Aan mij toegewezen',
    unclaimed: 'Nog door niemand opgepakt',
    others: 'Bij iemand anders',
    nothingMine: 'Deze dag heeft niets voor jou.',
    nothingUnclaimed: 'Elke taak van deze dag is opgepakt.',
    taken: 'Opgepakt',
    done: 'Klaar',
    take: 'Oppakken',
    release: 'Terugleggen',
    addTask: 'Taak toevoegen',
    fields: {
      title: 'Wat moet er gebeuren',
      note: 'Een notitie (optioneel)',
      assignToMe: 'Aan mij toewijzen',
      titleRequired: 'Een taak heeft iets te doen nodig'
    }
  },
  overview: {
    title: 'Overzicht',
    period: 'Periode',
    periodDays: (days: number) => `Laatste ${days} dagen`
  },
  listPages: {
    searchCustomers: 'Typ om klanten te zoeken...',
    searchPets: 'Typ om dieren te zoeken...',
    emptyCustomers: 'Zoek een klant om de gegevens te zien.',
    emptyPets: 'Zoek een dier om de gegevens te zien.',
    noPets: 'Nog geen dieren.',
    allPets: 'Alle dieren',
    emptyBookings: 'Nog geen boekingen.',
    emptyContactPeople: 'Nog geen contactpersonen.',
    noResults: 'Hier staat nog niets.',
    deleteFailed: 'Verwijderen is mislukt. Er is niets gewijzigd.',
    saveFailed: 'Opslaan is mislukt. Er is niets gewijzigd.',
    cancelFailed: 'Annuleren is mislukt. Er is niets gewijzigd.',
    prerequisitePets: 'Voeg eerst een dier toe — dit heeft er een nodig.',
    prerequisiteCustomer: 'Vul eerst je gegevens in — dit heeft ze nodig.',
    prerequisiteContactPerson:
      'Voeg eerst een contactpersoon toe — dit heeft er een nodig.',
    savedCustomer: 'Je gegevens zijn opgeslagen.',
    savedContactPerson: 'Contactpersoon opgeslagen.',
    savedPet: 'Dier opgeslagen.',
    petDeleted: 'Dier verwijderd.',
    deletePet: 'Dier verwijderen',
    deletePetConfirm: (name) =>
      `{0} verwijderen? De vaccinaties en boekingen gaan mee.`.replace(
        '{0}',
        name
      ),
    contactPersonDeleted: 'Contactpersoon verwijderd.',
    deleteContactPerson: 'Contactpersoon verwijderen',
    editContactPerson: 'Contactpersoon bewerken',
    deleteCustomerDetails: 'Verwijder mijn gegevens',
    deleteCustomerDetailsConfirm:
      'Je klantgegevens bij deze winkel verwijderen? Dieren en boekingen moeten eerst weg zijn — de winkel houdt die voor haar administratie.',
    customerDetailsDeleted: 'Je gegevens zijn verwijderd.',
    deleteContactPersonConfirm: (name) =>
      `{0} verwijderen? Dit kan niet worden teruggedraaid.`.replace(
        '{0}',
        name
      ),
    savedBooking: 'Boeking opgeslagen.',
    cancelledBooking: 'Boeking geannuleerd.',
    savedDaycare: 'Opvangdata opgeslagen.',
    cancelledDaycare: 'Opvangdata geannuleerd.',
    purchaseStarted: 'Aankoop van het abonnement gestart.'
  },

  administration: { title: 'Administratie' },
  printSummary: {
    arrivals: (n: number) => `${n} aankomst${n === 1 ? '' : 'en'}`,
    departures: (n: number) => `${n} vertrek${n === 1 ? '' : 'ken'}`,
    daycare: (n: number) => `${n} opvang`
  },
  frontDesk: {
    title: 'Vandaag bij de balie',
    nothingWaiting: 'Er is niets geboekt voor deze dag.',
    arrivals: (n: number) => `${n} aankomst${n === 1 ? '' : 'en'} verwacht`,
    departures: (n: number) =>
      `${n} vertrek${n === 1 ? '' : 'ken'} voor te bereiden`,
    daycare: (n: number) => `${n} opvangbezoek${n === 1 ? '' : 'en'} vandaag`,
    openAgenda: 'Open de agenda',
    openPlan: 'Open de planning'
  },
  needsAttention: {
    title: 'Vraagt aandacht',
    nothingWaiting: 'Er wacht niets op een beslissing.',
    approvals: (n: number) =>
      `${n} boeking${n === 1 ? '' : 'en'} wacht op goedkeuring`,
    daycare: (n: number) =>
      `${n} opvangdatum${n === 1 ? '' : 's'} wacht op bevestiging`,
    review: (n: number) => `Beoordeel ${n} boeking${n === 1 ? '' : 'en'}`,
    openDaycare: 'Open de opvangkalender'
  },

  accounts: {
    title: 'Accounts',
    create: 'Account aanmaken',
    resetPassword: 'Wachtwoord opnieuw instellen',
    email: 'E-mailadres',
    name: 'Naam',
    password: 'Wachtwoord',
    rolesLabel: 'Rollen',
    account: 'Account',
    required: 'Dit veld is nodig.',
    passwordRule: 'Minstens acht tekens.',
    accountCreated: (email: string) =>
      `Het account voor ${email} is aangemaakt.`,
    passwordReset: 'Het nieuwe wachtwoord is ingesteld.'
  },
  openingTimes: { title: 'Openingstijden' },
  integrations: {
    title: 'Integraties',
    connected: 'Verbonden',
    failed: 'Verbinding mislukt',
    notDeployed: 'Niet ingesteld op deze installatie',
    backToIntegrations: 'Terug naar integraties',
    disconnect: 'Verbreek verbinding',
    disconnectConfirm:
      'De koppeling met deze dienst verwijderen? Het account hier kan opnieuw gevraagd worden, aan de andere kant wordt niets verwijderd.',
    disconnected: 'De koppeling is verwijderd.'
  },
  labelsPage: {
    title: 'Labels',
    print: 'Afdrukken',
    choosePets: 'Kies een dier om de labels af te drukken.',
    openBooking: 'Open een boeking om de labels af te drukken.'
  },
  home: 'Start',
  labelsBookings: 'Boekingslabels',
  navigation: {
    today: 'Dag',
    kennels: 'Kennels',
    queue: 'Wachtrij',
    more: 'Meer',
    rail: 'Onderdelen',
    menu: 'Menu',
    switchRole: 'Kijk als',
    activeRole: 'Actieve rol',
    frontDesk: 'Balie',
    backOffice: 'Kantoor',
    settings: 'Instellingen',
    myAccount: 'Mijn account',
    allDestinations: 'Overige'
  },
  context: {
    needsYou: 'Wacht op jou',
    nothingNeedsYou: 'Er wacht niets op je.',
    approvals: 'Reserveringen om goed te keuren',
    daycareConfirmations: 'Dagopvang om te bevestigen',
    customerWaiting: 'Goed te keuren boekingen',
    customerVaccinations: 'Te controleren vaccinaties'
  },
  pageState: {
    loading: 'Laden',
    emptyFirstTitle: 'Hier staat nog niets',
    emptyFirstBody: 'Voeg het eerste item toe om te beginnen.',
    emptyTitle: 'Geen resultaten',
    emptyBody: 'Geen resultaten voor de huidige filters.',
    clearFilters: 'Filters wissen',
    create: 'Toevoegen',
    errorTitle: 'Deze pagina kon niet laden',
    retry: 'Opnieuw',
    noAccessTitle: 'Niet beschikbaar voor deze rol',
    noAccessBody: 'Deze pagina vereist een rol die dit account niet heeft.',
    goHere: 'Naar het overzicht',
    back: 'Terug'
  },
  document: { title: 'Documenten', download: 'Downloaden' }
}

export default lang
