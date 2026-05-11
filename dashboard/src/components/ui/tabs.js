"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

// Context carries activeValue + setter so no props leak onto DOM elements
const TabsContext = React.createContext({ activeValue: '', onValueChange: () => {} })

const Tabs = ({ children, defaultValue, className, onValueChange }) => {
  const [value, setValue] = React.useState(defaultValue)

  const handleValueChange = React.useCallback((newValue) => {
    setValue(newValue)
    if (onValueChange) onValueChange(newValue)
  }, [onValueChange])

  return (
    <TabsContext.Provider value={{ activeValue: value, onValueChange: handleValueChange }}>
      <div className={cn("w-full", className)}>
        {children}
      </div>
    </TabsContext.Provider>
  )
}

const TabsList = ({ children, className }) => {
  const { activeValue, onValueChange } = React.useContext(TabsContext)
  return (
    <div className={cn("inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground", className)}>
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child, {
            isActive: child.props.value === activeValue,
            onClick: () => onValueChange(child.props.value),
          })
        }
        return child
      })}
    </div>
  )
}

const TabsTrigger = ({ children, value, isActive, onClick, className }) => (
  <button
    role="tab"
    aria-selected={isActive}
    data-state={isActive ? 'active' : 'inactive'}
    onClick={onClick}
    className={cn(
      "inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
      isActive ? "bg-background text-foreground shadow-sm" : "hover:bg-background/20"
    )}
  >
    {children}
  </button>
)

const TabsContent = ({ children, value, className }) => {
  const { activeValue } = React.useContext(TabsContext)
  if (value !== activeValue) return null
  return (
    <div
      role="tabpanel"
      className={cn("mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", className)}
    >
      {children}
    </div>
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
