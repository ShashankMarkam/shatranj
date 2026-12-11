import { useTranslation } from 'react-i18next';

/** Marks a screen whose data is placeholder until its feature is built. */
export function PreviewTag() {
  const { t } = useTranslation();
  return <span className="preview-tag">{t('preview.tag')}</span>;
}
