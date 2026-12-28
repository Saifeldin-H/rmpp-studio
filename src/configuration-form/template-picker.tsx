import React from 'react';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import ButtonGroup from 'react-bootstrap/ButtonGroup';
import Form from 'react-bootstrap/Form';
import InputGroup from 'react-bootstrap/InputGroup';
import OverlayTrigger from 'react-bootstrap/OverlayTrigger';
import Stack from 'react-bootstrap/Stack';
import Tooltip from 'react-bootstrap/Tooltip';
import { type WithTranslation, withTranslation } from 'react-i18next';

import { ATTACHMENT_ENCRYPTED, ATTACHMENT_OK, ATTACHMENT_WRONG_PASSWORD, getJsonAttachment } from '~/lib/attachments';
import { CONFIG_FILE, parseSavedConfig, type SavedDocumentConfig } from '~/lib/saved-config';
import { getTemplate, getTemplateList } from '~/templates/registry';
import type { TemplateId, TemplatePreset } from '~/templates/types';

const STATUS_EMPTY = 'EMPTY';
const STATUS_LOADING = 'LOADING';
const STATUS_ERROR = 'ERROR';
const STATUS_SUCCESS = 'SUCCESS';
const STATUS_PASSWORD_REQUIRED = 'PASSWORD_REQUIRED';
const STATUS_WRONG_PASSWORD = 'WRONG_PASSWORD';

type Status =
  | typeof STATUS_EMPTY
  | typeof STATUS_LOADING
  | typeof STATUS_ERROR
  | typeof STATUS_SUCCESS
  | typeof STATUS_PASSWORD_REQUIRED
  | typeof STATUS_WRONG_PASSWORD;

interface TemplatePickerProps extends WithTranslation {
  templateId: TemplateId;
  onTemplateSelect: (templateId: TemplateId) => void;
  onPresetApply: (data: unknown) => void;
  onConfigLoad: (config: SavedDocumentConfig, password?: string) => void;
}

interface TemplatePickerState {
  status: Status;
  password: string;
  hasReusedPassword: boolean;
}

class TemplatePicker extends React.PureComponent<TemplatePickerProps, TemplatePickerState> {
  state: TemplatePickerState = {
    status: STATUS_EMPTY,
    password: '',
    hasReusedPassword: false,
  };

  pendingFileData: ArrayBuffer | null = null;

  handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    this.setState({
      status: STATUS_LOADING,
      password: '',
      hasReusedPassword: false,
    });

    const reader = new FileReader();
    reader.onload = this.handleFileLoad;
    reader.readAsArrayBuffer(file);
  };

  handleFileLoad = (event: ProgressEvent<FileReader>) => {
    this.pendingFileData = event.target?.result as ArrayBuffer;
    this.loadConfig().catch(() => this.setState({ status: STATUS_ERROR }));
  };

  handlePasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    this.setState({ password: event.target.value });
  };

  handleUnlock = () => {
    this.setState({ status: STATUS_LOADING });
    this.loadConfig(this.state.password).catch(() => this.setState({ status: STATUS_ERROR }));
  };

  handlePasswordKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') {
      return;
    }

    event.preventDefault();
    this.handleUnlock();
  };

  async loadConfig(password?: string) {
    if (!this.pendingFileData) {
      return;
    }

    const { status, data } = await getJsonAttachment(this.pendingFileData, CONFIG_FILE, password);

    switch (status) {
      case ATTACHMENT_ENCRYPTED:
        this.setState({ status: STATUS_PASSWORD_REQUIRED });
        return;

      case ATTACHMENT_WRONG_PASSWORD:
        this.setState({ status: STATUS_WRONG_PASSWORD });
        return;

      case ATTACHMENT_OK:
        break;

      default:
        this.setState({ status: STATUS_ERROR });
        return;
    }

    try {
      const parsed = parseSavedConfig(data, (templateId, raw) => getTemplate(templateId).normalizeData(raw));
      this.setState({
        status: STATUS_SUCCESS,
        password: '',
        hasReusedPassword: !!password,
      });
      this.props.onConfigLoad(parsed, password);
    } catch {
      this.setState({ status: STATUS_ERROR });
    }
  }

  renderPasswordPrompt(variant: 'warning' | 'danger', message: string) {
    const { t } = this.props;
    return (
      <Alert variant={variant} className="mt-2 mb-0">
        {message}
        <InputGroup className="mt-2">
          <Form.Control
            type="password"
            aria-label={t('configuration.selector.upload.password.label')}
            placeholder={t('configuration.selector.upload.password.label')}
            value={this.state.password}
            onChange={this.handlePasswordChange}
            onKeyDown={this.handlePasswordKeyDown}
          />
          <Button variant="outline-secondary" onClick={this.handleUnlock}>
            {t('configuration.selector.upload.password.unlock')}
          </Button>
        </InputGroup>
      </Alert>
    );
  }

  renderStatusMessage() {
    const { t } = this.props;

    switch (this.state.status) {
      case STATUS_LOADING:
        return (
          <Alert variant="info" className="mt-2 mb-0">
            {t('configuration.selector.upload.loading')}
          </Alert>
        );

      case STATUS_ERROR:
        return (
          <Alert variant="danger" className="mt-2 mb-0">
            {t('configuration.selector.upload.error')}
          </Alert>
        );

      case STATUS_SUCCESS:
        return (
          <Alert variant="success" className="mt-2 mb-0">
            {t('configuration.selector.upload.success')}
            {this.state.hasReusedPassword && ` ${t('configuration.selector.upload.password.reused')}`}
          </Alert>
        );

      case STATUS_PASSWORD_REQUIRED:
        return this.renderPasswordPrompt('warning', t('configuration.selector.upload.password.required'));

      case STATUS_WRONG_PASSWORD:
        return this.renderPasswordPrompt('danger', t('configuration.selector.upload.password.wrong'));

      case STATUS_EMPTY:
      default:
        return null;
    }
  }

  renderPresetButton = (preset: TemplatePreset<unknown>) => {
    return (
      <OverlayTrigger key={preset.id} placement="bottom" overlay={<Tooltip>{preset.description}</Tooltip>}>
        <Button
          variant={preset.variant || 'outline-secondary'}
          onClick={() => this.props.onPresetApply(preset.createData())}
        >
          {preset.label}
        </Button>
      </OverlayTrigger>
    );
  };

  render() {
    const { t, templateId, onTemplateSelect } = this.props;
    const templates = getTemplateList();
    const activeTemplate = getTemplate(templateId);

    return (
      <Stack gap={3}>
        <div>
          <Form.Label className="mt-0">{t('configuration.template-picker.label')}</Form.Label>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {templates.map((tpl) => {
              const isSelected = tpl.id === templateId;
              return (
                <Button
                  key={tpl.id}
                  variant={isSelected ? 'primary' : 'outline-secondary'}
                  onClick={() => onTemplateSelect(tpl.id)}
                >
                  {tpl.label}
                </Button>
              );
            })}
          </div>
          <Form.Text className="text-muted d-block mt-1">{activeTemplate.description}</Form.Text>
        </div>

        {activeTemplate.presets.length > 0 && (
          <div>
            <Form.Label className="mt-0">{t('configuration.selector.template.label')}</Form.Label>
            <div className="mt-1">
              <ButtonGroup aria-label="Template presets">
                {activeTemplate.presets.map(this.renderPresetButton)}
              </ButtonGroup>
            </div>
          </div>
        )}

        <Form.Group controlId="configurationFile">
          <Form.Label className="mt-0">{t('configuration.selector.upload.label')}</Form.Label>
          <Form.Control type="file" accept=".pdf" onChange={this.handleFileChange} />
          {this.renderStatusMessage()}
        </Form.Group>
      </Stack>
    );
  }
}

export default withTranslation(['app', 'config'])(TemplatePicker);
