import { useState } from 'react';
import { useChoosePartner } from '../../../features/partners/index.ts';

export const useProfileMenu = () => {
  const choosePartner = useChoosePartner();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const openPicker = (): void => {
    choosePartner.reset();
    setMenuOpen(false);
    setPickerOpen(true);
  };

  const closePicker = (): void => {
    setPickerOpen(false);
  };

  const closePickerUnlessSaving = (): void => {
    if (!choosePartner.isPending) {
      closePicker();
    }
  };

  const choose = (slot: number | null): void => {
    choosePartner.mutate(slot, { onSuccess: closePicker });
  };

  return {
    menuOpen,
    setMenuOpen,
    pickerOpen,
    openPicker,
    closePicker: closePickerUnlessSaving,
    choose,
    saving: choosePartner.isPending,
    saveFailed: choosePartner.isError,
  };
};
