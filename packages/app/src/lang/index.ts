export interface Language {
  isoName: string
  edit: string
  cancel: string
  undo: string
  serverError: string
  search: string
  open: string
  goTo: string
  administrator: string
  employee: string
  dayOverview: string
  customers: string
  customersPage: {
    title: string
  }
  labels: string
  tbd: string
  pricesSubjectToChange: string
  welcome: string
  privacyPolicy: string
  404: string
  goHome: string
  updateAvailable: string
  refresh: string
  boarding: string
  update: string
  page: string
  print: string
  next: string
  previous: string
  more: string
  yes: string
  no: string
  today: string
  delete: string
  documentation: string
  add: string
  darkMode: string
  moreOptions: string
  language: string
  termsAndConditions: string
  redirecting: string
  redirectFailed: string
  announce: {
    saved: string
    created: string
    deleted: string
    cancelled: string
    results: (count: number) => string
    discardTitle: string
    discardBody: string
    discard: string
    keepEditing: string
  }
  account: {
    pets: string
    bookings: string
    title: string
    fields: {
      email: string
      roles: string
      verified: string
      name: string
    }
    roles: {
      administrator: string
      employee: string
      intern: string
      manager: string
    }
    messages: {
      addRole: string
      removeRole: string
      changeEmailAddress: string
    }
  }
  agenda: {
    title: string
    day: string
    week: string
    empty: string
    emptyDay: string
    swipeHint: string
    legend: string
    stay: string
  }
  availability: {
    selectDates: string
    title: string
    messages: {
      doesNotApplyToApprovedBookings: string
      addBooking: string
    }
  }
  configuration: {
    title: string
    loading: string
    errorLoading: string
    periods: string
    emailTemplates: string
    openingTimes: string
    integrations: string
    documents: string
  }
  customer: {
    title: string
    addTitle: string
    customer: string
    fields: {
      gender: string
      firstName: string
      lastName: string
      postalCode: string
      address: string
      city: string
      telephoneNumber: string
      veterinarian: string
      comments: string
    }
    validations: {
      fieldRequired: string
    }
    messages: {
      selectCustomer: string
      addressAdminOnly: string
    }
  }
  contactPerson: {
    title: string
    addTitle: string
    fields: {
      firstName: string
      lastName: string
      telephoneNumber: string
    }
    validations: {
      fieldRequired: string
    }
    messages: {
      addCustomerDetails: string
      edit: string
      delete: string
      deleteConfirm: (name: string) => string
    }
  }
  pet: {
    messages: {
      delete: string
      deleteConfirm: (name: string) => string
      deleted: string
    }
    editTitle: string
    addTitle: string
    title: string
    fields: {
      species: string
      name: string
      gender: string
      breed: string
      category: string
      sterilized: string
      chemicalSterilizationDate: string
      chipNumber?: string
      birthDate: string
      color: string
      medicines: string
      food: string
      weight: string
      deceased: string
      particularities: string
      comments: string
      insured: string
    }
    species: {
      dog: string
      cat: string
    }
    genders: {
      male: string
      female: string
      other: string
    }
    vaccination: {
      title: string
      expirationDate: string
      expired: string
      missingVaccinations: string
      dog: {
        smallCocktail: string
        largeCocktail: string
        cocktail: string
      }
      types: {
        kennelcough: string
        parvo: string
        hepatitis: string
        distemper: string
        leptospirosis: string
        rabies: string
        panleukopenia: string
        rhinotracheitis: string
        caliciviruses: string
        leukemia: string
      }
    }
    validations: {
      fieldRequired: string
    }
    messages: {
      medicinesGiven: string
      medicinesNone: string
      addCustomerDetails: string
      addContactPeople: string
      chemicalSterilizationDate: string
      noCategoryAssigned: string
      isChemicallySterilized: string
      showVaccinations: string
      vaccinationsMissing: string
      delete: string
      foodMoreThanTwoTimesADay: string
      hasMedication: string
    }
    labels: {
      open: string
    }
    food: {
      fields: {
        timesADay: string
        amount: string
        amountUnit: string
        kind: string
      }
      unit: {
        gram: string
        pieces: string
      }
    }
    relations: {
      relations: string
    }
    // Declared by en-US/nl but never added to the interface (excess-property error).
    alerts: {
      title: string
      condition: string
      startDate: string
      endDate: string
      addAlert: string
      inHeat: string
      needsRest: string
      aggressive: string
      diabetic: string
      since: string
      until: string
      ongoing: string
      editAlert: string
      deleteAlert: string
      endBeforeStart: string
    }
  }
  booking: {
    title: string
    booking: string
    from: string
    until: string
    days: string
    history: string
    arrivals: string
    departures: string
    labels: {
      addBooking: string
    }
    costs: {
      title: string
      name: string
      price: string
      quantity: string
      discount: string
      total: string
      subtotal: string
      vat: string
      downPayment: string
      paid: string
    }
    status: {
      pending: string
      approved: string
      canceled: string
      canceledoutsideperiod: string
      rejected: string
      standby: string
      awaitingdownpayment: string
    }
    fields: {
      startDate: string
      endDate: string
      startTime: string
      endTime: string
      pets: string
      comments: string
      orderId: string
      status: string
      services: string
    }
    messages: {
      addPets: string
      termsAndConditions: string
      viewTermsAndConditions: string
      cancelationReason: string
      openCustomer: string
      openBooking: string
      openPets: string
      isDoubleBooked: string
      cancelDoubleBookings: string
      settleCancelation: string
      bookingModified: string
      changeDaycareToBooking: string
      editBooking: string
      upcomingBookings: string
      inHouse: string
      endedBookings: string
      cancelledBookings: string
      otherBookings: string
      noUpcomingBookings: string
      overlapsWithUnavailablePeriod: string
      openInvoice: string
      invoicePaid: string
      invoiceOpen: (amount: string) => string
      invoiceRefund: (amount: string) => string
      invoiceSynchronized: string
      submitted: string
      skipDownPayment: string
      unpaidBookings: (days: number) => string
      approvedAfterDownPayment: string
    }
    helpers: {
      status: {
        pending: string
        approved: string
        canceled: string
        canceledoutsideperiod: string
        rejected: string
        standby: string
        awaitingdownpayment: string
      }
    }
    replies: {
      approve: string
      reject: string
      standby: string
      reply: string
      cancel: string
      settleCancelation: string
    }
    validations: {
      fieldRequired: string
      termsAndConditions: string
      approvedAfterDownPayment: string
    }
  }
  bookings: {
    title: string
  }
  service: {
    title: string
    fields: {
      name: string
      description: string
      type: string
      listPrice: string
      price: string
      comments: string
      hidden: string
      disabled: string
    }
    type: {
      appointment: string
      surcharge: string
    }
    helpers: {
      priceHint: string
      hiddenHint: string
    }
    messages: {
      verifyDeletion: string
    }
  }
  daycare: {
    title: string
    daycare: string
    fields: {
      status: string
    }
    labels: {
      addDaycare: string
      selectedDates: string
      upcomingDates: string
    }
    messages: {
      addPets: string
      cancelSelected: string
      verifyCancelation: string
      verifyApproval: string
      verifyRejection: string
      verifyStandby: string
      submitted: string
      openPets: string
      selectDaysHint: string
      selectDateForDaycare: string
      selectPlusToAdd: string
      datesInMonth: (n: number) => string
      noUpcomingDates: string
      cancelDate: string
      clickDateToSelect: string
      selectPetToStart: string
      selectedDatesCount: (n: number) => string
      datesAdded: string
      datesAddedSummary: (n: number, pets: string) => string
      datesSelected: string
    }
    replies: {
      approve: string
      reject: string
      standby: string
    }
    status: {
      pending: string
      approved: string
      canceled: string
      rejected: string
      standby: string
    }
  }
  occupancy: {
    title: string
    labels: {
      date: string
    }
  }
  openingTime: {
    fields: {
      name: string
      startTime: string
      startDayCounted: string
      endTime: string
      endDayCounted: string
      daysOfWeek: string
      unavailableHolidays: string
      disabled: string
      type: string
    }
    type: {
      all: string
      arrival: string
      departure: string
    }
    helpers: {
      dayCountedHint: string
      daysCountedMessage: string
    }
    messages: {
      verifyDeletion: string
      noOpeningTimesOnSelectedDate: string
    }
  }
  period: {
    title: string
    fields: {
      startDate: string
      endDate: string
      type: string
      comments: string
      minimumRatingForException: string
    }
    type: {
      unavailableforall: string
      unavailableforbookings: string
      unavailablefordaycare: string
    }
    messages: {
      verifyDeletion: string
    }
  }
  vacation: {
    title: string
    fields: {
      name: string
      startDate: string
      endDate: string
      surchargePerDay: string
    }
    messages: {
      verifyDeletion: string
    }
  }
  announcement: {
    title: string
    fields: {
      title: string
      message: string
      type: string
      expirationDate: string
    }
    type: {
      general: string
      important: string
      priority: string
      urgent: string
    }
    messages: {
      verifyDeletion: string
      none: string
    }
  }
  category: {
    title: string
    fields: {
      species: string
      order: string
      name: string
      price: string
      productId: string
    }
    helpers: {
      productIdHint: string
      orderHint: string
    }
    messages: {
      verifyDeletion: string
    }
  }
  categoryPrice: {
    fields: {
      date: string
      listPrice: string
    }
    labels: {
      addPrice: string
    }
    messages: {
      verifyDeletion: string
    }
  }
  information: {
    title: string
    messages: {
      termsAndConditions: string
      openingTimes: string
      petHealth: string
      vaccinations: string
      missingVaccinations: string
    }
  }
  daycareSubscription: {
    title: string
    fields: {
      description: string
      numberOfDays: string
      validityPeriod: string
      listPrice: string
    }
    labels: {
      year: string
      years: string
      month: string
      months: string

      day: string
      days: string
    }
    messages: {
      verifyDeletion: string
      addDaycareSubscriptionNotification: string
      noActiveSubscriptions: string
    }
  }
  customerDaycareSubscription: {
    title: string
    fields: {
      effectiveDate: string
      validityPeriod: string
    }
    labels: {
      overview: string
      purchase: string
      purchaseSubscription: string
      checkout: string
      showAll: string
      edit: string
      expired: string
    }
    helpers: {
      status: {
        paid: string
        open: string
        canceled: string
      }
    }
    messages: {
      daycareSubscriptionRequired: string
      remainingDays: string
      noRemainingDays: string
    }
  }
  errors: {
    invalid_type: ({
      path,
      expected,
      received
    }: {
      path: string
      expected?: string
      received?: string
    }) => string
  }
  building: {
    title: string
    building: string
    fields: {
      name: string
      location: string
      description: string
      order: string
    }
    helpers: {
      orderHint: string
    }
    messages: {
      verifyDeletion: string
    }
  }
  kennel: {
    title: string
    kennel: string
    fields: {
      name: string
      description: string
      order: string
      capacity: string
      building: string
    }
    helpers: {
      orderHint: string
    }
    messages: {
      verifyDeletion: string
    }
  }
  kennellayout: {
    title: string
    labels: {
      date: string
      today: string
      tomorrow: string
      print: string
    }
    dialog: {
      waitlist: string
      back: string
      placeTitle: string
      rating: string
      ratingBands: {
        poor: string
        fair: string
        ok: string
        good: string
        great: string
      }
      legend: string
      free: string
      freeSummary: string
      noKennels: string
      noBuildings: string
      assignDone: string
      assignFailed: string
    }
    messages: {
      selectKennel: string
      nobodyWaiting: string
    }
  }
  financial: {
    noUnpaidBookings: string
    title: string
    total: string
    payment: {
      amountDue: string
      amountPaid: string
      amountRefunded: string
    }
  }
  dashboard: {
    account: {
      menu: {
        title: string
        editCustomer: string
        editContactPeople: string
        editPets: string
        addOrViewBooking: string
        addOrViewDaycareDates: string
      }
    }
  }
  overview: {
    title: string
  }
  listPages: {
    searchCustomers: string
    searchPets: string
    emptyCustomers: string
    emptyPets: string
    noPets: string
    allPets: string
    emptyBookings: string
    emptyContactPeople: string
    noResults: string
    deleteFailed: string
    saveFailed: string
    cancelFailed: string
    prerequisitePets: string
    prerequisiteCustomer: string
    prerequisiteContactPerson: string
    savedCustomer: string
    savedContactPerson: string
    savedPet: string
    petDeleted: string
    deletePet: string
    deletePetConfirm: (name: string) => string
    contactPersonDeleted: string
    deleteContactPerson: string
    deleteContactPersonConfirm: (name: string) => string
    editContactPerson: string
    savedBooking: string
    cancelledBooking: string
    savedDaycare: string
    cancelledDaycare: string
    purchaseStarted: string
  }

  administration: { title: string }
  accounts: { title: string }
  openingTimes: { title: string }
  integrations: {
    title: string
    connected: string
    failed: string
  }
  labelsPage: {
    title: string
    print: string
    choosePets: string
    openBooking: string
  }
  document: { title: string }
  home: string
  labelsBookings: string
  navigation: {
    today: string
    kennels: string
    queue: string
    more: string
    frontDesk: string
    backOffice: string
    settings: string
    allDestinations: string
    rail: string
    menu: string
    switchRole: string
    activeRole: string
  }
  context: {
    needsYou: string
    nothingNeedsYou: string
    approvals: string
    customerWaiting: string
    customerVaccinations: string
    daycareConfirmations: string
  }
  pageState: {
    loading: string
    emptyFirstTitle: string
    emptyFirstBody: string
    emptyTitle: string
    emptyBody: string
    clearFilters: string
    create: string
    errorTitle: string
    retry: string
    noAccessTitle: string
    back: string
    noAccessBody: string
    goHere: string
  }
}

import type { Ref } from 'vue'
import { ref } from 'vue'
import en from './en-US.js'
export const lang = ref(en)

const locales = import.meta.glob<{ default: Language }>([
  './*.ts',
  '!./index.ts'
])

export const defineLang = (lang: Language) => {
  return lang
}

export const useLang = () => {
  return lang as Ref<Language>
}

let loadingLanguage = false
export const loadLang = async (isoName: string) => {
  if (!loadingLanguage) {
    loadingLanguage = true
    try {
      const data = (await locales[`./${isoName}.ts`]()).default

      if (data) {
        lang.value = data
      }
    } catch (e) {
      if (import.meta.env.DEBUG) console.error(e)
      throw new Error(`[petboarding] Failed to load ${isoName} language file.`)
    }
    loadingLanguage = false
  }
}
