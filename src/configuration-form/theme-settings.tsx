import Button from 'react-bootstrap/Button';
import ButtonGroup from 'react-bootstrap/ButtonGroup';
import Card from 'react-bootstrap/Card';
import Form from 'react-bootstrap/Form';
import { useTranslation } from 'react-i18next';

import { COLOR_THEME_IDS, COLOR_THEMES, type ColorThemeId } from '~/lib/color-themes';
import { AVAILABLE_ORIENTATIONS, getResolvedPageSize, type Orientation, type PageProperties } from '~/lib/device-utils';

interface ThemeSettingsProps extends PageProperties {
  orientation: Orientation;
  colorTheme: ColorThemeId;
  onOrientationChange: (orientation: Orientation) => void;
  onColorThemeChange: (colorTheme: ColorThemeId) => void;
}

function ThemeSettings({
  pageSize,
  orientation,
  colorTheme,
  onOrientationChange,
  onColorThemeChange,
}: ThemeSettingsProps) {
  const { t } = useTranslation('app');
  const [resolvedWidth, resolvedHeight] = getResolvedPageSize({ pageSize, orientation });
  const activeTheme = COLOR_THEMES[colorTheme];

  return (
    <Card className="mt-3">
      <Card.Header>{t('configuration.general.appearance.title')}</Card.Header>
      <Card.Body>
        <Form.Group className="mb-3">
          <Form.Label className="d-flex justify-content-between align-items-center mt-0">
            <span>{t('configuration.general.orientation.label')}</span>
            <small className="text-muted fw-normal">
              {resolvedWidth} × {resolvedHeight} px
            </small>
          </Form.Label>
          <ButtonGroup className="w-100 mt-1" aria-label={t('configuration.general.orientation.label')}>
            {AVAILABLE_ORIENTATIONS.map((value) => (
              <Button
                key={value}
                variant={orientation === value ? 'primary' : 'outline-secondary'}
                onClick={() => onOrientationChange(value)}
              >
                {t(`configuration.general.orientation.${value}`)}
              </Button>
            ))}
          </ButtonGroup>
        </Form.Group>

        <Form.Group>
          <Form.Label className="mt-0">{t('configuration.general.color-theme.label')}</Form.Label>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {COLOR_THEME_IDS.map((id) => {
              const theme = COLOR_THEMES[id];
              const isSelected = id === colorTheme;
              return (
                <Button
                  key={id}
                  size="sm"
                  variant={isSelected ? 'primary' : 'outline-secondary'}
                  className="d-inline-flex align-items-center gap-2"
                  onClick={() => onColorThemeChange(id)}
                  title={theme.description}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      backgroundColor: theme.swatch,
                      border: '1px solid rgba(255, 255, 255, 0.85)',
                      boxShadow: isSelected ? '0 0 0 1.5px rgba(255, 255, 255, 0.9)' : undefined,
                    }}
                  />
                  <span>{theme.label}</span>
                </Button>
              );
            })}
          </div>
          <Form.Text className="text-muted d-block mt-1">{activeTheme.description}</Form.Text>
        </Form.Group>
      </Card.Body>
    </Card>
  );
}

export default ThemeSettings;
