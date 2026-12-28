import React from 'react';
import Badge from 'react-bootstrap/Badge';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import Form from 'react-bootstrap/Form';
import Spinner from 'react-bootstrap/Spinner';
import { type WithTranslation, withTranslation } from 'react-i18next';

import PdfPreviewCard, { type PreviewProps } from '~/components/pdf-preview-card';

interface PreviewColumnProps extends WithTranslation, PreviewProps {
  isLivePreviewEnabled: boolean;
  isAutoPausedForPassword: boolean;
  onToggleLivePreview: (enabled: boolean) => void;
  onRefresh: () => void;
}

class PreviewColumn extends React.PureComponent<PreviewColumnProps> {
  render() {
    const {
      blobUrl,
      expectedTime,
      isGeneratingPdf,
      isGeneratingPreview,
      isLivePreviewEnabled,
      isAutoPausedForPassword,
      onDownload,
      onRefresh,
      onToggleLivePreview,
      t,
    } = this.props;
    return (
      <Card className="preview-card flex-lg-grow-1 min-h-0">
        <Card.Header className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span>{t('preview.title')}</span>
            {isGeneratingPreview && Boolean(blobUrl) && (
              <Badge bg="secondary" className="d-inline-flex align-items-center gap-1 fw-normal">
                <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />
                {t('preview.updating')}
              </Badge>
            )}
            {isLivePreviewEnabled && isAutoPausedForPassword && (
              <Badge bg="light" text="dark" className="fw-normal border">
                {t('preview.paused-password')}
              </Badge>
            )}
          </div>
          <div className="d-flex align-items-center gap-3">
            <Form.Check
              id="livePreviewToggle"
              type="switch"
              className="mb-0"
              label={t('preview.live-toggle')}
              checked={isLivePreviewEnabled}
              onChange={(event) => onToggleLivePreview(event.target.checked)}
            />
            <Button
              variant="outline-secondary"
              size="sm"
              disabled={isGeneratingPreview || isGeneratingPdf}
              onClick={onRefresh}
            >
              {t('preview.refresh')}
            </Button>
          </div>
        </Card.Header>
        <Card.Body className="pb-0 d-flex flex-column min-h-0">
          <PdfPreviewCard
            blobUrl={blobUrl}
            expectedTime={expectedTime}
            isGeneratingPdf={isGeneratingPdf}
            isGeneratingPreview={isGeneratingPreview}
            onDownload={onDownload}
          />
        </Card.Body>
      </Card>
    );
  }
}

export default withTranslation('app')(PreviewColumn);
