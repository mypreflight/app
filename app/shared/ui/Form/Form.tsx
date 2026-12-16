import {
  Formik,
  Form as FormikForm,
  type FormikHelpers,
  type FormikProps,
  validateYupSchema,
  yupToFormErrors,
} from "formik";
import React from "react";
import type { ObjectSchema } from "yup";
import { FocusFirstError } from "~/shared/ui/Form/FocusFirstError";

type Props<T extends object> = {
  id?: string;
  initialValues: T;
  validationSchema?: ObjectSchema<T>;
  onSubmit: (data: T) => void;
  innerRef?: React.Ref<FormikProps<T>>;
  children: React.ReactNode;
};

export function Form<T extends object>({
  id,
  initialValues,
  validationSchema,
  onSubmit,
  innerRef,
  children,
}: Props<T>) {
  const submitValid = async (values: T, helpers: FormikHelpers<T>) => {
    if (validationSchema !== undefined) {
      try {
        await validateYupSchema(values, validationSchema);
      } catch (error) {
        helpers.setErrors(yupToFormErrors(error));
        return;
      }
    }

    return onSubmit(values);
  };

  return (
    <Formik
      initialValues={initialValues}
      onSubmit={submitValid}
      enableReinitialize
      validationSchema={validationSchema}
      validateOnChange
      validateOnBlur
      innerRef={innerRef}
    >
      <FormikForm id={id} noValidate>
        <FocusFirstError />
        {children}
      </FormikForm>
    </Formik>
  );
}
