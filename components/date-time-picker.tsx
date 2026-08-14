"use client"

import * as React from "react"
import { format } from "date-fns"
import { zhCN as zhCNDateFns } from "date-fns/locale"
import { CalendarClockIcon, ChevronDownIcon } from "lucide-react"
import { zhCN as zhCNDayPicker } from "react-day-picker/locale"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"

const HOURS = Array.from({ length: 24 }, (_, index) => index)
const MINUTES = Array.from({ length: 60 }, (_, index) => index)
const TIME_WHEEL_ITEM_HEIGHT = 32
const TIME_WHEEL_VISIBLE_ITEMS = 7
const TIME_WHEEL_VIEWPORT_HEIGHT = TIME_WHEEL_VISIBLE_ITEMS * TIME_WHEEL_ITEM_HEIGHT
const TIME_WHEEL_CENTER_OFFSET = Math.floor(TIME_WHEEL_VISIBLE_ITEMS / 2)
const TIME_WHEEL_FADE_HEIGHT = TIME_WHEEL_CENTER_OFFSET * TIME_WHEEL_ITEM_HEIGHT
const TIME_WHEEL_LOOP_COPIES = 7
const TIME_WHEEL_MIDDLE_COPY = Math.floor(TIME_WHEEL_LOOP_COPIES / 2)
const TIME_WHEEL_SETTLE_DELAY = 120

type DateTimePickerProps = {
  id?: string
  value: Date
  onChange: (value: Date) => void
  disabled?: boolean
  "aria-invalid"?: boolean
}

type TimeWheelProps = {
  label: string
  options: number[]
  value: number
  onValueChange: (value: number) => void
}

function formatTimeValue(value: number) {
  return value.toString().padStart(2, "0")
}

function TimeWheel({ label, options, value, onValueChange }: TimeWheelProps) {
  const listboxId = React.useId()
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const settleTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasPositionedRef = React.useRef(false)
  const loopedOptions = React.useMemo(
    () =>
      Array.from(
        { length: options.length * TIME_WHEEL_LOOP_COPIES },
        (_, index) => options[index % options.length]
      ),
    [options]
  )

  const getMiddleIndex = React.useCallback(
    (nextValue: number) => {
      const optionIndex = options.indexOf(nextValue)
      return TIME_WHEEL_MIDDLE_COPY * options.length + Math.max(0, optionIndex)
    },
    [options]
  )

  const [activeIndex, setActiveIndex] = React.useState(() => getMiddleIndex(value))
  const activeIndexRef = React.useRef(activeIndex)

  const scrollToIndex = React.useCallback(
    (nextIndex: number, behavior: ScrollBehavior) => {
      const clampedIndex = Math.min(loopedOptions.length - 1, Math.max(0, nextIndex))

      activeIndexRef.current = clampedIndex
      setActiveIndex(clampedIndex)
      viewportRef.current?.scrollTo({
        top: (clampedIndex - TIME_WHEEL_CENTER_OFFSET) * TIME_WHEEL_ITEM_HEIGHT,
        behavior,
      })
    },
    [loopedOptions.length]
  )

  const getClosestIndex = React.useCallback(
    (nextValue: number) => {
      const optionIndex = options.indexOf(nextValue)
      if (optionIndex < 0) return getMiddleIndex(nextValue)

      const closestCopy = Math.round((activeIndexRef.current - optionIndex) / options.length)
      const copyIndex = Math.min(TIME_WHEEL_LOOP_COPIES - 1, Math.max(0, closestCopy))

      return copyIndex * options.length + optionIndex
    },
    [getMiddleIndex, options]
  )

  React.useLayoutEffect(() => {
    if (!hasPositionedRef.current) {
      hasPositionedRef.current = true
      scrollToIndex(getMiddleIndex(value), "auto")
      return
    }

    if (loopedOptions[activeIndexRef.current] !== value) {
      scrollToIndex(getClosestIndex(value), "auto")
    }
  }, [getClosestIndex, getMiddleIndex, loopedOptions, scrollToIndex, value])

  React.useEffect(() => {
    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current)
    }
  }, [])

  function selectIndex(nextIndex: number, behavior: ScrollBehavior = "smooth") {
    const nextValue = loopedOptions[nextIndex]
    if (nextValue === undefined) return

    scrollToIndex(nextIndex, behavior)
    if (nextValue !== value) onValueChange(nextValue)
  }

  function handleScroll() {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current)

    settleTimerRef.current = setTimeout(() => {
      const viewport = viewportRef.current
      if (!viewport) return

      const nextIndex = Math.min(
        loopedOptions.length - 1,
        Math.max(
          0,
          Math.round(viewport.scrollTop / TIME_WHEEL_ITEM_HEIGHT) + TIME_WHEEL_CENTER_OFFSET
        )
      )
      const nextValue = loopedOptions[nextIndex]

      activeIndexRef.current = nextIndex
      setActiveIndex(nextIndex)
      if (nextValue !== value) onValueChange(nextValue)

      const isNearStart = nextIndex < options.length
      const isNearEnd = nextIndex >= loopedOptions.length - options.length

      if (isNearStart || isNearEnd) {
        scrollToIndex(getMiddleIndex(nextValue), "auto")
      }
    }, TIME_WHEEL_SETTLE_DELAY)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    let nextIndex = activeIndexRef.current

    if (event.key === "ArrowUp") nextIndex -= 1
    else if (event.key === "ArrowDown") nextIndex += 1
    else if (event.key === "Home") nextIndex = getClosestIndex(options[0])
    else if (event.key === "End") nextIndex = getClosestIndex(options[options.length - 1])
    else return

    event.preventDefault()
    selectIndex(nextIndex)
  }

  return (
    <Field className="gap-4">
      <FieldLabel id={`${listboxId}-label`} className="h-8 w-full items-center justify-center">
        {label}
      </FieldLabel>
      <div className="relative">
        <div
          ref={viewportRef}
          id={listboxId}
          role="listbox"
          tabIndex={0}
          aria-labelledby={`${listboxId}-label`}
          aria-orientation="vertical"
          aria-activedescendant={`${listboxId}-${activeIndex}`}
          className="snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ height: TIME_WHEEL_VIEWPORT_HEIGHT }}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
        >
          {loopedOptions.map((option, index) => (
            <div key={`${option}-${index}`} className="h-8 snap-center">
              <Button
                id={`${listboxId}-${index}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={index === activeIndex}
                variant={index === activeIndex ? "default" : "ghost"}
                size="sm"
                className="w-full"
                onClick={() => selectIndex(index)}
              >
                {formatTimeValue(option)}
              </Button>
            </div>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 bg-popover/70 backdrop-blur-[1.5px]"
          style={{
            height: TIME_WHEEL_FADE_HEIGHT,
            maskImage: "linear-gradient(to bottom, black 0%, black 20%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 20%, transparent 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 bg-popover/70 backdrop-blur-[1.5px]"
          style={{
            height: TIME_WHEEL_FADE_HEIGHT,
            maskImage: "linear-gradient(to top, black 0%, black 20%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to top, black 0%, black 20%, transparent 100%)",
          }}
        />
      </div>
    </Field>
  )
}

export function DateTimePicker({
  id,
  value,
  onChange,
  disabled,
  "aria-invalid": ariaInvalid,
}: DateTimePickerProps) {
  const [open, setOpen] = React.useState(false)

  function updateDate(date: Date) {
    const nextValue = new Date(date)
    nextValue.setHours(value.getHours(), value.getMinutes(), 0, 0)
    onChange(nextValue)
  }

  function updateHours(hours: number) {
    const nextValue = new Date(value)
    nextValue.setHours(hours, value.getMinutes(), 0, 0)
    onChange(nextValue)
  }

  function updateMinutes(minutes: number) {
    const nextValue = new Date(value)
    nextValue.setHours(value.getHours(), minutes, 0, 0)
    onChange(nextValue)
  }

  function selectNow() {
    const now = new Date()
    now.setSeconds(0, 0)
    onChange(now)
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
            className="w-full"
          />
        }
      >
        <div className="w-full flex justify-between items-center">
          <div className="flex justify-center items-center gap-1.5">
            <CalendarClockIcon data-icon="inline-start" />
            {format(value, "yyyy年M月d日 HH:mm", { locale: zhCNDateFns })}
          </div>
          <ChevronDownIcon data-icon="inline-end" />
        </div>
      </PopoverTrigger>
      <PopoverContent
        className="max-h-(--available-height) w-auto max-w-[calc(100vw-2rem)] gap-0 overflow-auto p-0"
        align="start"
      >
        <div className="flex flex-col sm:flex-row">
          <Calendar
            mode="single"
            required
            selected={value}
            defaultMonth={value}
            captionLayout="dropdown"
            locale={zhCNDayPicker}
            onSelect={updateDate}
          />
          <Separator className="sm:hidden" />
          <Separator orientation="vertical" className="hidden sm:block" />
          <div className="flex flex-col gap-3 p-3 sm:w-40">
            <FieldGroup className="grid grid-cols-2 gap-3">
              <TimeWheel
                label="小时"
                options={HOURS}
                value={value.getHours()}
                onValueChange={updateHours}
              />
              <TimeWheel
                label="分钟"
                options={MINUTES}
                value={value.getMinutes()}
                onValueChange={updateMinutes}
              />
            </FieldGroup>
            <div className="flex justify-center">
              <Button type="button" variant="outline" size="sm" onClick={selectNow}>
                现在
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
