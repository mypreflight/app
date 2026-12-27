import { Modal, ModalBody, ModalHeader, TextInput } from "flowbite-react";
import { type FormEvent, useId, useRef, useState } from "react";
import { ZuluTime } from "~/features/flight/components/Dashboard/Tracking/Card/ZuluTime";
import type { SetEntryTime } from "~/features/flight/hooks/useOceanicEntry";
import { entryTimeNear } from "~/features/flight/model/calculation/entryTime.calculation";
import type { OceanicEntry } from "~/features/flight/model/oceanicEntry.model";
import { dateToIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";

type Props = {
  entry: OceanicEntry;
  onSet: SetEntryTime;
  close: () => void;
};

export function EntryTimeModal({ entry, onSet, close }: Props) {
  const [text, setText] = useState(() => dateToIcaoTime(entry.at));
  const [isWrong, setIsWrong] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const noteId = useId();

  const save = (event: FormEvent) => {
    event.preventDefault();
    const at = entryTimeNear(text, entry.planned);
    if (at === null) {
      setIsWrong(true);
      input.current?.focus();
      return;
    }
    onSet(at.getTime() === entry.planned.getTime() ? null : at);
    close();
  };
  const putPlanBack = () => {
    onSet(null);
    close();
  };

  return (
    <Modal size="sm" show onClose={close} initialFocus={input}>
      <ModalHeader>Entry time at {entry.fix}</ModalHeader>
      <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
        <ModalBody>
          <label htmlFor={inputId} className="text-sm font-medium text-gray-900 dark:text-white">
            Time, UTC
          </label>
          <TextInput
            id={inputId}
            ref={input}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setIsWrong(false);
            }}
            inputMode="numeric"
            autoComplete="off"
            maxLength={5}
            color={isWrong ? "failure" : "gray"}
            aria-invalid={isWrong}
            aria-describedby={noteId}
            className="mt-1.5 w-32 [&_input]:font-mono [&_input]:text-lg [&_input]:tabular-nums"
          />
          <p
            id={noteId}
            role={isWrong ? "alert" : undefined}
            className={
              isWrong ? "mt-2 text-sm text-red-700 dark:text-red-400" : "mt-2 text-sm text-gray-600 dark:text-gray-400"
            }
          >
            {isWrong ? (
              "Type four digits, such as 1351."
            ) : (
              <>
                The flight plan says <ZuluTime at={entry.planned} />.
              </>
            )}
          </p>
        </ModalBody>
        <ModalActions
          cancel={{ onClick: close }}
          secondary={entry.isSetByPilot ? { label: "Use the flight plan", onClick: putPlanBack } : undefined}
          confirm={{ label: "Save", type: "submit" }}
        />
      </form>
    </Modal>
  );
}
