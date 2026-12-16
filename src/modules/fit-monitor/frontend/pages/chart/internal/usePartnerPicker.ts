import { useState } from 'react';
import { useChoosePartner } from '../../../features/partners/index.ts';

export const usePartnerPicker = () => {
  const choosePartner = useChoosePartner();
  const [isOpen, setIsOpen] = useState(false);

  const open = (): void => {
    choosePartner.reset();
    setIsOpen(true);
  };

  const close = (): void => {
    setIsOpen(false);
  };

  const closeUnlessSaving = (): void => {
    if (!choosePartner.isPending) {
      close();
    }
  };

  const choose = (slot: number | null): void => {
    choosePartner.mutate(slot, { onSuccess: close });
  };

  return {
    isOpen,
    open,
    close: closeUnlessSaving,
    choose,
    saving: choosePartner.isPending,
    saveFailed: choosePartner.isError,
  };
};
