"use client"

import * as React from "react"
import { format } from "date-fns"
import { zhCN as zhCNDateFns } from "date-fns/locale"
import { CalendarIcon, ChevronDownIcon } from "lucide-react"
import { zhCN as zhCNDayPicker } from "react-day-picker/locale"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

type DatePickerProps = {
  id?: string
  value: Date
  onChange: (value: Date) => void
  disabled?: boolean
  "aria-invalid"?: boolean
}

export function DatePicker({
  id,
  value,
  onChange,
  disabled,
  "aria-invalid": ariaInvalid,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)

  function selectDate(date: Date) {
    onChange(date)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-invalid={ariaInvalid}
            className="w-full justify-between"
          />
        }
      >
        <span className="flex min-w-0 items-center gap-2">
          <CalendarIcon data-icon="inline-start" />
          <span className="truncate">{format(value, "yyyy年M月d日", { locale: zhCNDateFns })}</span>
        </span>
        <ChevronDownIcon data-icon="inline-end" />
      </PopoverTrigger>
      <PopoverContent className="w-auto overflow-hidden p-0" align="start">
        <Calendar
          mode="single"
          required
          selected={value}
          defaultMonth={value}
          captionLayout="dropdown"
          locale={zhCNDayPicker}
          onSelect={selectDate}
        />
      </PopoverContent>
    </Popover>
  )
}
