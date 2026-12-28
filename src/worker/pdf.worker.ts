import i18n, { changeLanguage } from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import React from 'react';
import { initReactI18next } from 'react-i18next';

import { handleLanguageChange, i18nConfiguration } from '~/config/i18n';
import { createBaseConfig } from '~/lib/base-config';
import { utf8ToBase64 } from '~/lib/base64';
import { encryptPdf } from '~/lib/encryption';
import { Font, pdf } from '~/lib/pdf';
import type { PdfWorkerRequest, PdfWorkerResponse } from '~/lib/pdf-generator';
import { CONFIG_CURRENT_VERSION, CONFIG_FILE, type SavedDocumentConfig } from '~/lib/saved-config';
import { AVAILABLE_FONTS, getCJKFontDefinition, getFontDefinition } from '~/pdf/lib/fonts';
import { getPdfTemplate } from '~/pdf/templates/registry';
import '~/config/dayjs';

const i18nReady = i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    ...i18nConfiguration(import.meta.glob('/src/locales/*/{pdf,config}.json', { eager: true, import: 'default' })),
    react: {
      useSuspense: false,
    },
  });

function encodeConfig(config: SavedDocumentConfig) {
  return 'data:text/plain;base64,' + utf8ToBase64(JSON.stringify(config));
}

// Effectively disables hyphenation
function hyphenationCallback(word: string) {
  return [word];
}

Font.registerHyphenationCallback(hyphenationCallback);
AVAILABLE_FONTS.forEach((font) => Font.register(getFontDefinition(font)));
Font.register(getCJKFontDefinition());
Font.registerEmojiSource({
  format: 'png',
  url: 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/72x72/',
});

let latestPreviewRequestId = 0;
let renderQueue: Promise<void> = Promise.resolve();

function extractFirstDayOfWeek(data: unknown): number | undefined {
  if (data && typeof data === 'object' && 'firstDayOfWeek' in data) {
    const value = (data as { firstDayOfWeek?: unknown }).firstDayOfWeek;
    return typeof value === 'number' ? value : undefined;
  }
  return undefined;
}

async function renderPdf(request: PdfWorkerRequest) {
  const { templateId, language, isPreview, password, isPasswordEnabledInPreview } = request;
  const template = getPdfTemplate(templateId);
  const base = createBaseConfig(request.base);
  const templateData = template.normalizeData(request.data);
  const userPassword = password && (!isPreview || isPasswordEnabledInPreview) ? password : undefined;

  await i18nReady;
  await changeLanguage(language);
  handleLanguageChange(language, extractFirstDayOfWeek(templateData));

  const document = React.createElement(template.PdfDocument, { base, data: templateData, isPreview }, null);
  const savedConfig: SavedDocumentConfig = {
    version: CONFIG_CURRENT_VERSION,
    templateId,
    language,
    base,
    data: templateData,
  };

  const instance = pdf(document, {
    attachments: [
      {
        src: encodeConfig(savedConfig),
        options: {
          name: CONFIG_FILE,
          type: 'application/json',
          hidden: false,
        },
      },
    ],
  });
  const blob = await instance.toBlob();
  instance.updateContainer(null);
  return userPassword ? encryptPdf(blob, userPassword) : blob;
}

function postResponse(response: PdfWorkerResponse) {
  self.postMessage(response);
}

self.onmessage = ({ data }: MessageEvent<PdfWorkerRequest>) => {
  if (data.isPreview) {
    latestPreviewRequestId = Math.max(latestPreviewRequestId, data.requestId);
  }

  renderQueue = renderQueue.then(async () => {
    if (data.isPreview && data.requestId < latestPreviewRequestId) {
      postResponse({ requestId: data.requestId, cancelled: true });
      return;
    }

    try {
      const blob = await renderPdf(data);
      postResponse({ requestId: data.requestId, blob });
    } catch (error: unknown) {
      postResponse({ requestId: data.requestId, error: String(error) });
    }
  });
};
