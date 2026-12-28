import React from 'react';
import { type WithTranslation, withTranslation } from 'react-i18next';

import Configuration from '~/configuration';
import { createBaseConfig } from '~/lib/base-config';
import { CONFIG_CURRENT_VERSION, type SavedDocumentConfig } from '~/lib/saved-config';
import Navigation from '~/navigation';
import { getTemplate } from '~/templates/registry';
import { TEMPLATE_CALENDAR } from '~/templates/types';

interface LoaderState {
  config?: SavedDocumentConfig;
}

class Loader extends React.Component<WithTranslation, LoaderState> {
  state: LoaderState = {};

  componentDidMount() {
    const template = getTemplate(TEMPLATE_CALENDAR);
    this.setState({
      config: {
        version: CONFIG_CURRENT_VERSION,
        templateId: TEMPLATE_CALENDAR,
        base: createBaseConfig(),
        data: template.createDefaultData(),
      },
    });
  }

  render() {
    if (!this.state.config) {
      return null;
    }

    return (
      <>
        <Navigation />
        <Configuration initialConfig={this.state.config} />
      </>
    );
  }
}

export default withTranslation(['app', 'config'])(Loader);
