import { ButtonContent, type ToastVariant } from '@components/ui';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/context/toast.context';

const variants = ['success', 'warning', 'info', 'error'] as const satisfies readonly ToastVariant[];

export function ToastExample() {
  const { t } = useTranslation();
  const showToast = useToast();

  return variants.map((variant) => {
    const title = t(`common.${variant}NotificationTitle`);
    return (
      <ButtonContent
        key={variant}
        variant={variant === 'error' ? 'destructive' : variant}
        label={title}
        fullWidth
        onPress={() =>
          showToast({ variant, title, message: t(`componentCatalog.toast.${variant}`) })
        }
        testID={`component-toast-${variant}`}
      />
    );
  });
}
