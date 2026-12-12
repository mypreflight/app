import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import React from "react";
import { DrillCard } from "~/features/notoc/components/DrillCard";
import type { NotocDrill } from "~/features/notoc/model/notoc.model";

type Props = {
  drill: NotocDrill;
  subject: string;
  close: () => void;
};

export function DrillModal({ drill, subject, close }: Props) {
  return (
    <Modal size="md" show onClose={close} dismissible>
      <ModalHeader>{`Emergency response drill for ${subject}`}</ModalHeader>
      <ModalBody>
        <DrillCard drill={drill} />
      </ModalBody>
    </Modal>
  );
}
