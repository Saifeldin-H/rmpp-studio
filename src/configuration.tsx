import dayjs from 'dayjs/esm';
import i18n, { changeLanguage } from 'i18next';
import React from 'react';
import Accordion from 'react-bootstrap/Accordion';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Col from 'react-bootstrap/Col';
import Container from 'react-bootstrap/Container';
import Form from 'react-bootstrap/Form';
import Row from 'react-bootstrap/Row';
import Spinner from 'react-bootstrap/Spinner';
import Stack from 'react-bootstrap/Stack';
import { type WithTranslation, withTranslation } from 'react-i18next';

import PdfProgress from '~/components/pdf-progress';
import PreviewColumn from '~/components/preview-column';
import DeviceSettings from '~/configuration-form/device-settings';
import LineSettings from '~/configuration-form/line-settings';
import PasswordSettings from '~/configuration-form/password-settings';
import TemplatePicker from '~/configuration-form/template-picker';
import ThemeSettings from '~/configuration-form/theme-settings';
import type { FieldChangeHandler, ToggleHandler } from '~/configuration-form/types';
import type { BaseDocumentConfig } from '~/lib/base-config';
import type { ColorThemeId } from '~/lib/color-themes';
import { CUSTOM, getPageProperties, getSidebarOffset, type Orientation } from '~/lib/device-utils';
import { downloadBlob } from '~/lib/download';
import {
  createPdfGenerator,
  type PasswordOptions,
  type PdfGenerateRequest,
  PdfRequestCancelledError,
} from '~/lib/pdf-generator';
import type { SavedDocumentConfig } from '~/lib/saved-config';
import { isHorizontalSidebar, SIDEBAR_LEFT, SIDEBAR_RIGHT } from '~/lib/sidebar-utils';
import { getTemplate } from '~/templates/registry';
import type { TemplateId } from '~/templates/types';

import 'bootstrap/dist/css/bootstrap.min.css';
import '~/theme.css';
import './app.css';

interface ConfigurationProps extends WithTranslation {
  initialConfig: SavedDocumentConfig;
}

interface ConfigurationState extends PasswordOptions {
  templateId: TemplateId;
  base: BaseDocumentConfig;
  dataByTemplate: Partial<Record<TemplateId, unknown>>;
  isLivePreviewEnabled: boolean;
  isPreviewStale: boolean;
  isGeneratingPdf: boolean;
  isGeneratingPreview: boolean;
  previewError: string | null;
  blobUrl: string | null;
  lastPreviewTime: number;
  lastFullTime: number | null;
}

class Configuration extends React.PureComponent<ConfigurationProps, ConfigurationState> {
  state: ConfigurationState = {
    templateId: this.props.initialConfig.templateId,
    base: this.props.initialConfig.base,
    dataByTemplate: {
      [this.props.initialConfig.templateId]: this.props.initialConfig.data,
    },
    isLivePreviewEnabled: true,
    isPreviewStale: false,
    isGeneratingPdf: false,
    isGeneratingPreview: false,
    previewError: null,
    blobUrl: null,
    lastPreviewTime: 10000,
    lastFullTime: null,
    password: '',
    isPasswordEnabledInPreview: true,
  };

  pdfGenerator = createPdfGenerator();
  previewTimer: ReturnType<typeof setTimeout> | null = null;
  activePreviewToken = 0;

  isAutoPausedForPassword(state: Pick<ConfigurationState, 'password' | 'isPasswordEnabledInPreview'> = this.state) {
    return Boolean(state.password && state.isPasswordEnabledInPreview);
  }

  clearPreviewTimer() {
    if (this.previewTimer !== null) {
      clearTimeout(this.previewTimer);
      this.previewTimer = null;
    }
  }

  schedulePreview(delayMs = 500) {
    this.clearPreviewTimer();
    this.previewTimer = setTimeout(() => {
      this.previewTimer = null;
      void this.runPreview();
    }, delayMs);
  }

  componentDidMount() {
    i18n.on('languageChanged', this.handleLanguageChange);
    if (!this.isAutoPausedForPassword()) {
      this.schedulePreview(0);
    }
  }

  componentWillUnmount() {
    i18n.off('languageChanged', this.handleLanguageChange);
    this.clearPreviewTimer();
    this.pdfGenerator.dispose();
  }

  componentDidUpdate(_prevProps: ConfigurationProps, prevState: ConfigurationState) {
    if (prevState.blobUrl && prevState.blobUrl !== this.state.blobUrl) {
      URL.revokeObjectURL(prevState.blobUrl);
    }

    const configChanged =
      prevState.templateId !== this.state.templateId ||
      prevState.base !== this.state.base ||
      prevState.dataByTemplate !== this.state.dataByTemplate ||
      prevState.password !== this.state.password ||
      prevState.isPasswordEnabledInPreview !== this.state.isPasswordEnabledInPreview;

    if (configChanged) {
      if (this.state.isLivePreviewEnabled && !this.isAutoPausedForPassword()) {
        this.schedulePreview(500);
      } else {
        this.clearPreviewTimer();
        if (!this.state.isPreviewStale) {
          this.setState({ isPreviewStale: true });
        }
      }
    } else if (
      !prevState.isLivePreviewEnabled &&
      this.state.isLivePreviewEnabled &&
      (!this.state.blobUrl || this.state.isPreviewStale) &&
      !this.isAutoPausedForPassword()
    ) {
      this.schedulePreview(0);
    }
  }

  getActiveData() {
    const existing = this.state.dataByTemplate[this.state.templateId];
    if (existing !== undefined) {
      return existing;
    }
    return getTemplate(this.state.templateId).createDefaultData();
  }

  handleTemplateSelect = (templateId: TemplateId) => {
    this.setState((prev) => ({
      templateId,
      lastFullTime: null,
      dataByTemplate: {
        ...prev.dataByTemplate,
        [templateId]: prev.dataByTemplate[templateId] ?? getTemplate(templateId).createDefaultData(),
      },
    }));
  };

  handlePresetApply = (data: unknown) => {
    this.setState((prev) => ({
      dataByTemplate: {
        ...prev.dataByTemplate,
        [prev.templateId]: data,
      },
    }));
  };

  handleTemplateDataChange = (updater: (prev: unknown) => unknown) => {
    this.setState((prev) => {
      const current = prev.dataByTemplate[prev.templateId] ?? getTemplate(prev.templateId).createDefaultData();
      return {
        dataByTemplate: {
          ...prev.dataByTemplate,
          [prev.templateId]: updater(current),
        },
      };
    });
  };

  handleConfigLoad = (config: SavedDocumentConfig, password?: string) => {
    this.setState((prev) => ({
      templateId: config.templateId,
      base: config.base,
      dataByTemplate: {
        ...prev.dataByTemplate,
        [config.templateId]: config.data,
      },
      password: password || prev.password,
      lastFullTime: null,
      previewError: null,
    }));
    if (config.language) {
      void changeLanguage(config.language);
    }
  };

  handleLanguageChange = () => {
    const activeData = this.getActiveData();
    if (activeData && typeof activeData === 'object' && 'firstDayOfWeek' in activeData) {
      const weekStart = (activeData as { firstDayOfWeek?: unknown }).firstDayOfWeek;
      if (typeof weekStart === 'number') {
        dayjs.updateLocale(i18n.language, { weekStart });
      }
    }
    if (this.state.isLivePreviewEnabled && !this.isAutoPausedForPassword()) {
      this.schedulePreview(250);
    }
  };

  handleToggleLivePreview = (enabled: boolean) => {
    if (!enabled) {
      this.clearPreviewTimer();
    }
    this.setState({ isLivePreviewEnabled: enabled });
  };

  updateBase(changes: Partial<BaseDocumentConfig>) {
    this.setState((prev) => ({
      base: { ...prev.base, ...changes },
    }));
  }

  handleBaseFieldChange: FieldChangeHandler = (event) => {
    const targetId = event.target.id;

    let value: unknown =
      event.target.type !== 'checkbox' ? event.target.value : (event.target as HTMLInputElement).checked;
    if (event.target.type === 'number' || event.target.dataset.type === 'number') {
      value = Number(value);
    }

    if (targetId === 'password' || targetId === 'isPasswordEnabledInPreview') {
      this.setState({ [targetId]: value } as unknown as Pick<ConfigurationState, keyof PasswordOptions>);
      return;
    }

    if (targetId === 'resolutionX' || targetId === 'resolutionY') {
      this.setState((prev) => ({
        base: {
          ...prev.base,
          pageSize:
            targetId === 'resolutionX'
              ? [value as number, prev.base.pageSize[1]]
              : [prev.base.pageSize[0], value as number],
        },
      }));
      return;
    }

    this.setState((prev) => {
      const nextBase: BaseDocumentConfig = {
        ...prev.base,
        [targetId]: value,
      };

      if (targetId === 'device') {
        const device = value as string;
        if (device !== CUSTOM) {
          const { dpi, pageSize } = getPageProperties(device);
          nextBase.dpi = dpi;
          nextBase.pageSize = pageSize;
          if (prev.base.sidebarOffset > 0) {
            nextBase.sidebarOffset = getSidebarOffset(device);
          }
        }
      } else if (targetId === 'isLeftHanded' && isHorizontalSidebar(prev.base.sidebarPosition)) {
        nextBase.sidebarPosition = (value as boolean) ? SIDEBAR_RIGHT : SIDEBAR_LEFT;
      }

      return { base: nextBase };
    });
  };

  handleOrientationChange = (orientation: Orientation) => {
    this.updateBase({ orientation });
  };

  handleColorThemeChange = (colorTheme: ColorThemeId) => {
    this.updateBase({ colorTheme });
  };

  handleSidebarToggle: ToggleHandler = (checked) => {
    if (!checked) {
      this.updateBase({ sidebarOffset: 0 });
      return;
    }

    this.setState((prev) => ({
      base: {
        ...prev.base,
        sidebarOffset: getSidebarOffset(prev.base.device),
        sidebarPosition: prev.base.isLeftHanded ? SIDEBAR_RIGHT : SIDEBAR_LEFT,
      },
    }));
  };

  getWorkerMessage(isPreview: boolean): PdfGenerateRequest {
    return {
      isPreview,
      language: i18n.language,
      templateId: this.state.templateId,
      base: this.state.base,
      data: this.getActiveData(),
      password: this.state.password,
      isPasswordEnabledInPreview: this.state.isPasswordEnabledInPreview,
    };
  }

  runPreview = async () => {
    this.clearPreviewTimer();
    const token = ++this.activePreviewToken;
    this.setState({ isGeneratingPreview: true, previewError: null });

    try {
      const { blob, duration } = await this.pdfGenerator.generate(this.getWorkerMessage(true));
      if (token !== this.activePreviewToken) {
        return;
      }
      this.setState({
        blobUrl: URL.createObjectURL(blob),
        lastPreviewTime: duration,
        isGeneratingPreview: false,
        isPreviewStale: false,
      });
    } catch (error) {
      if (error instanceof PdfRequestCancelledError || token !== this.activePreviewToken) {
        return;
      }
      this.setState({
        isGeneratingPreview: false,
        previewError: error instanceof Error ? error.message : String(error),
      });
    }
  };

  handlePreview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await this.runPreview();
  };

  handleDownload = async () => {
    const template = getTemplate(this.state.templateId);
    const activeData = this.getActiveData();
    this.setState({ isGeneratingPdf: true, previewError: null });

    try {
      const { blob, duration } = await this.pdfGenerator.generate(this.getWorkerMessage(false));
      this.setState({ lastFullTime: duration });
      downloadBlob(blob, template.getFileName(activeData, this.state.base));
    } catch (error) {
      this.setState({
        previewError: error instanceof Error ? error.message : String(error),
      });
    } finally {
      this.setState({ isGeneratingPdf: false });
    }
  };

  renderConfigurationForm() {
    const { t } = this.props;
    const { isGeneratingPdf, isGeneratingPreview, templateId, base } = this.state;
    const template = getTemplate(templateId);
    const SettingsForm = template.SettingsForm;
    const activeData = this.getActiveData();

    return (
      <Form onSubmit={(event) => void this.handlePreview(event)}>
        <Accordion defaultActiveKey="start" className="my-3">
          <Accordion.Item eventKey="start">
            <Accordion.Header>{t('configuration.selector.label')}</Accordion.Header>
            <Accordion.Body>
              <TemplatePicker
                templateId={templateId}
                onTemplateSelect={this.handleTemplateSelect}
                onPresetApply={this.handlePresetApply}
                onConfigLoad={this.handleConfigLoad}
              />
            </Accordion.Body>
          </Accordion.Item>
          <Accordion.Item eventKey="general">
            <Accordion.Header>{t('configuration.general.label')}</Accordion.Header>
            <Accordion.Body>
              <DeviceSettings
                device={base.device}
                dpi={base.dpi}
                pageSize={base.pageSize}
                fontFamily={base.fontFamily}
                isLeftHanded={base.isLeftHanded}
                sidebarPosition={base.sidebarPosition}
                sidebarOffset={base.sidebarOffset}
                onChange={this.handleBaseFieldChange}
                onSidebarToggle={this.handleSidebarToggle}
              />
              <ThemeSettings
                dpi={base.dpi}
                pageSize={base.pageSize}
                orientation={base.orientation}
                colorTheme={base.colorTheme}
                onOrientationChange={this.handleOrientationChange}
                onColorThemeChange={this.handleColorThemeChange}
              />
              <LineSettings
                lineStyle={base.lineStyle}
                lineHeightPixels={base.lineHeightPixels}
                lineSpacingPixels={base.lineSpacingPixels}
                lineOpacity={base.lineOpacity}
                onChange={this.handleBaseFieldChange}
              />
              <PasswordSettings
                password={this.state.password}
                isPasswordEnabledInPreview={this.state.isPasswordEnabledInPreview}
                onChange={this.handleBaseFieldChange}
              />
            </Accordion.Body>
          </Accordion.Item>
          <SettingsForm base={base} data={activeData} onChange={this.handleTemplateDataChange} />
        </Accordion>
        {this.state.previewError && (
          <Alert variant="danger" dismissible onClose={() => this.setState({ previewError: null })}>
            {this.state.previewError}
          </Alert>
        )}
        <Stack direction="vertical" gap={2} className="pt-3 position-sticky bg-body refresh-button">
          <Button variant="primary" className="w-100" disabled={isGeneratingPreview || isGeneratingPdf} type="submit">
            {isGeneratingPreview ? (
              <>
                <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" className="me-1" />
                {t('configuration.button.generating')}
              </>
            ) : (
              t('configuration.button.refresh')
            )}
          </Button>
          {isGeneratingPreview && <PdfProgress expectedTime={this.state.lastPreviewTime} />}
          <Form.Text className="text-muted pb-3">{t('configuration.generation-description')}</Form.Text>
        </Stack>
      </Form>
    );
  }

  render() {
    const template = getTemplate(this.state.templateId);
    const activeData = this.getActiveData();
    const expectedTime =
      this.state.lastFullTime || template.estimateFullMultiplier(activeData) * this.state.lastPreviewTime;

    return (
      <Container className="d-flex flex-column flex-grow-1 min-h-0" fluid>
        <Row className="flex-lg-grow-1 flex-lg-nowrap min-h-0">
          <Col xs={12} lg={6} className="settings-column">
            {this.renderConfigurationForm()}
          </Col>
          <Col xs={12} lg={6} className="d-lg-flex flex-lg-column py-3">
            <PreviewColumn
              blobUrl={this.state.blobUrl}
              expectedTime={expectedTime}
              isGeneratingPdf={this.state.isGeneratingPdf}
              isGeneratingPreview={this.state.isGeneratingPreview}
              isLivePreviewEnabled={this.state.isLivePreviewEnabled}
              isAutoPausedForPassword={this.isAutoPausedForPassword()}
              onDownload={() => void this.handleDownload()}
              onRefresh={() => void this.runPreview()}
              onToggleLivePreview={this.handleToggleLivePreview}
            />
          </Col>
        </Row>
      </Container>
    );
  }
}

export default withTranslation(['app'])(Configuration);
