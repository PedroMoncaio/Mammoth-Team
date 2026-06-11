/* =====================================================
   MAMMOTH MUAY THAI TEAM
   script.js - Modular Architecture with Clean Code
   ===================================================== */

/**
 * APP CONFIG - Centralized configuration
 */
const APP_CONFIG = {
  WEBHOOK_URL: 'https://moncaio.app.n8n.cloud/webhook/agendamento',
  SCROLL_THRESHOLD: 40,
  FORM_VALIDATION_DELAY: 300,
  DOM_SELECTORS: {
    header: '#header',
    hamburger: '#hamburger',
    mobileNav: '#mobileNav',
    mobileNavLinks: '#mobileNav a',
    form: '#scheduleForm',
    submitBtn: '#submitBtn',
    successMsg: '#successMsg',
    newScheduleBtn: '#newScheduleBtn',
    formErrors: '.form__error',
    formGroups: '.form__group',
    formGroupsWithError: '.form__group.has-error',
    revealElements: '.info-card, .modal-card, .estrutura-item, .feature',
    dateInput: '#data',
    phoneInput: '#telefone',
    nomeInput: '#nome',
    horarioInput: '#horario',
    tipoAulaInput: '#tipo_aula',
    observacoesInput: '#observacoes'
  },
  FORM_RULES: {
    nome: { minLength: 3, errorId: 'erroNome' },
    telefone: { minLength: 10, maxLength: 11, errorId: 'erroTelefone' },
    data: { errorId: 'erroData' },
    horario: { errorId: 'erroHorario' },
    tipo_aula: { errorId: 'erroTipoAula' }
  }
};

/**
 * DOM CACHE - Cache frequently accessed DOM elements
 */
const DOMCache = {
  header: null,
  hamburger: null,
  mobileNav: null,
  form: null,
  submitBtn: null,
  successMsg: null,
  newScheduleBtn: null,
  dateInput: null,
  phoneInput: null,
  nomeInput: null,
  horarioInput: null,
  tipoAulaInput: null,
  observacoesInput: null,

  initialize() {
    Object.keys(this).forEach(key => {
      if (key !== 'initialize' && !key.startsWith('_')) {
        const selector = APP_CONFIG.DOM_SELECTORS[key];
        if (selector) this[key] = document.querySelector(selector);
      }
    });
  }
};

/**
 * UTILITIES - Helper functions
 */
const Utils = {
  getTodayDateString() {
    return new Date().toISOString().split('T')[0];
  },

  sanitizePhoneInput(value) {
    return value.replace(/\D/g, '').slice(0, 11);
  },

  formatPhoneNumber(digits) {
    if (digits.length === 0) return '';
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  },

  isValidPhoneNumber(digits) {
    return digits.length >= 10 && digits.length <= 11;
  },

  isValidDate(dateString) {
    return new Date(dateString + 'T00:00:00') >= new Date(Utils.getTodayDateString() + 'T00:00:00');
  },

  isValidName(name) {
    return name.trim().length >= 3;
  }
};

/**
 * FORM VALIDATION - Validation logic
 */
const FormValidator = {
  getFieldError(fieldName, value) {
    const rules = APP_CONFIG.FORM_RULES[fieldName];
    if (!rules) return null;

    switch (fieldName) {
      case 'nome':
        return !Utils.isValidName(value) ? 'Insira seu nome completo.' : null;
      case 'telefone':
        return !Utils.isValidPhoneNumber(value.replace(/\D/g, '')) ? 'Telefone inválido. Use DDD + número.' : null;
      case 'data':
        return !value ? 'Selecione uma data.' : !Utils.isValidDate(value) ? 'A data não pode ser no passado.' : null;
      case 'horario':
        return !value ? 'Selecione um horário.' : null;
      case 'tipo_aula':
        return !value ? 'Selecione o tipo de aula.' : null;
      default:
        return null;
    }
  },

  showError(fieldId, errorId, message) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(errorId);
    if (field?.parentElement) field.parentElement.classList.add('has-error');
    if (errorEl) errorEl.textContent = message;
  },

  clearError(fieldId, errorId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(errorId);
    if (field?.parentElement) field.parentElement.classList.remove('has-error');
    if (errorEl) errorEl.textContent = '';
  },

  validateField(fieldName) {
    const field = document.getElementById(fieldName);
    if (!field) return true;

    const rules = APP_CONFIG.FORM_RULES[fieldName];
    if (!rules) return true;

    const error = this.getFieldError(fieldName, field.value);
    if (error) {
      this.showError(fieldName, rules.errorId, error);
      return false;
    } else {
      this.clearError(fieldName, rules.errorId);
      return true;
    }
  },

  validateAllFields() {
    return Object.keys(APP_CONFIG.FORM_RULES).every(fieldName => this.validateField(fieldName));
  }
};

/**
 * FORM HANDLER - Form submission logic
 */
const FormHandler = {
  async submitForm(e) {
    e.preventDefault();

    if (!FormValidator.validateAllFields()) return;

    const payload = {
      nome: DOMCache.nomeInput.value.trim(),
      telefone: DOMCache.phoneInput.value.trim(),
      data: DOMCache.dateInput.value,
      horario: DOMCache.horarioInput.value,
      tipo_aula: DOMCache.tipoAulaInput.value,
      observacoes: DOMCache.observacoesInput.value.trim()
    };

    await this.sendToWebhook(payload);
  },

  async sendToWebhook(payload) {
    DOMCache.submitBtn.classList.add('loading');

    try {
      const response = await fetch(APP_CONFIG.WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok || response.status === 0) {
        this.showSuccessState();
      } else {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (err) {
      this.handleError(err);
    } finally {
      DOMCache.submitBtn.classList.remove('loading');
    }
  },

  showSuccessState() {
    DOMCache.form.style.display = 'none';
    DOMCache.successMsg.classList.add('show');
  },

  handleError(err) {
    console.error('Agendamento error:', err);
    alert('Erro ao enviar agendamento. Tente novamente ou ligue para nós.');
  },

  resetForm() {
    DOMCache.form.reset();
    DOMCache.form.style.display = '';
    DOMCache.successMsg.classList.remove('show');
    document.querySelectorAll(APP_CONFIG.DOM_SELECTORS.formErrors).forEach(el => el.textContent = '');
    document.querySelectorAll(APP_CONFIG.DOM_SELECTORS.formGroupsWithError).forEach(el => el.classList.remove('has-error'));
  }
};

/**
 * PHONE INPUT - Phone number formatting and input handling
 */
const PhoneInput = {
  setupMask(input) {
    input.addEventListener('input', (e) => {
      const digits = Utils.sanitizePhoneInput(e.target.value);
      e.target.value = Utils.formatPhoneNumber(digits);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && /[\s()-]$/.test(input.value)) {
        input.value = input.value.slice(0, -1);
        e.preventDefault();
      }
    });

    input.addEventListener('blur', () => FormValidator.validateField('telefone'));
  }
};

/**
 * HEADER - Header scroll behavior
 */
const Header = {
  setup(header) {
    window.addEventListener('scroll', () => {
      header.classList.toggle('scrolled', window.scrollY > APP_CONFIG.SCROLL_THRESHOLD);
    }, { passive: true });
  }
};

/**
 * MOBILE NAV - Mobile navigation toggle
 */
const MobileNav = {
  setup(hamburger, mobileNav) {
    hamburger.addEventListener('click', () => this.toggleMenu(hamburger, mobileNav));
    mobileNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => this.closeMenu(hamburger, mobileNav));
    });
  },

  toggleMenu(hamburger, mobileNav) {
    hamburger.classList.toggle('active');
    mobileNav.classList.toggle('open');
  },

  closeMenu(hamburger, mobileNav) {
    hamburger.classList.remove('active');
    mobileNav.classList.remove('open');
  }
};

/**
 * SCROLL REVEAL - Intersection Observer for animations
 */
const ScrollReveal = {
  setup() {
    const elements = document.querySelectorAll(APP_CONFIG.DOM_SELECTORS.revealElements);
    const observer = new IntersectionObserver(
      (entries) => this.handleIntersection(entries, observer),
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    elements.forEach((el, index) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(22px)';
      el.style.transition = `opacity 0.5s ease ${index * 0.06}s, transform 0.5s ease ${index * 0.06}s`;
      observer.observe(el);
    });
  },

  handleIntersection(entries, observer) {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }
};

/**
 * APP INITIALIZER - Main initialization
 */
const App = {
  init() {
    DOMCache.initialize();
    this.setupHeader();
    this.setupMobileNav();
    this.setupDateInput();
    this.setupPhoneInput();
    this.setupFormValidation();
    this.setupFormSubmit();
    this.setupScrollReveal();
  },

  setupHeader() {
    if (DOMCache.header) Header.setup(DOMCache.header);
  },

  setupMobileNav() {
    if (DOMCache.hamburger && DOMCache.mobileNav) {
      MobileNav.setup(DOMCache.hamburger, DOMCache.mobileNav);
    }
  },

  setupDateInput() {
    if (DOMCache.dateInput) {
      DOMCache.dateInput.setAttribute('min', Utils.getTodayDateString());
      DOMCache.dateInput.addEventListener('change', () => FormValidator.validateField('data'));
    }
  },

  setupPhoneInput() {
    if (DOMCache.phoneInput) {
      PhoneInput.setupMask(DOMCache.phoneInput);
    }
  },

  setupFormValidation() {
    Object.keys(APP_CONFIG.FORM_RULES).forEach(fieldName => {
      const field = document.getElementById(fieldName);
      if (field) {
        field.addEventListener('blur', () => FormValidator.validateField(fieldName));
      }
    });
  },

  setupFormSubmit() {
    if (DOMCache.form) {
      DOMCache.form.addEventListener('submit', (e) => FormHandler.submitForm(e));
    }
    if (DOMCache.newScheduleBtn) {
      DOMCache.newScheduleBtn.addEventListener('click', () => FormHandler.resetForm());
    }
  },

  setupScrollReveal() {
    ScrollReveal.setup();
  }
};

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => App.init());
} else {
  App.init();
}