import { useState } from 'react';
import { useLogout } from '../../../features/auth/index.ts';
import {
  useChoosePartner,
  usePartnerSlots,
  useYourPartner,
} from '../../../features/partners/index.ts';

export const useProfileMenu = () => {
  const yourPartner = useYourPartner();
  const partnerSlots = usePartnerSlots();
  const choosePartner = useChoosePartner();
  const logout = useLogout();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const partnerUnknown = yourPartner.isError && yourPartner.data === undefined;
  const slotsUnknown = partnerSlots.isError && partnerSlots.data === undefined;

  const followMenu = (open: boolean): void => {
    if (open) {
      logout.reset();
    }

    setMenuOpen(open);
  };

  const signOut = (): void => {
    logout.mutate();
  };

  const openPicker = (): void => {
    choosePartner.reset();
    void partnerSlots.refetch();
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

  const retryLoad = (): void => {
    void yourPartner.refetch();
    void partnerSlots.refetch();
  };

  return {
    yourSlot: yourPartner.data,
    slots: partnerSlots.data,
    loadFailed: partnerUnknown || slotsUnknown,
    retryLoad,
    menuOpen,
    followMenu,
    signOut,
    signingOut: logout.isPending,
    signOutFailed: logout.isError,
    pickerOpen,
    openPicker,
    closePicker: closePickerUnlessSaving,
    choose,
    saving: choosePartner.isPending,
    saveFailed: choosePartner.isError,
  };
};
