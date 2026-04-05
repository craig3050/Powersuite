"use client";

import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Waves, Cable, Layers, GitMerge, Wrench, ShieldCheck, Database, FileText, Link as LinkIcon, Bolt, Zap } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";

import multicoreArmouredData from '@/data/multicore_armoured_cable.json';
import singlecoreArmouredData from '@/data/singlecore_armoured_cable.json';
import fp600Data from '@/data/FP600_cable.json';
import groupingFactorsData from '@/data/grouping_factors.json';

type Phase = "single-phase" | "three-phase";
type InstallationMethod = "E_F" | "D";

const cableTypes = [
  "Multi-Core Armoured",
  "Single Core Armoured (Flat)",
  "Single Core Armoured (Trefoil)",
  "FTP120",
  "FP400",
  "FP600",
];

type VoltageOption = {
  label: string;
  value: number;
  phase: Phase;
};

const voltageOptions: VoltageOption[] = [
    { label: "230V Single Phase", value: 230, phase: "single-phase" },
    { label: "400V Three Phase", value: 400, phase: "three-phase" },
];

const groupingOptions = Array.from({ length: 20 }, (_, i) => String(i + 1));
const parallelOptions = Array.from({ length: 10 }, (_, i) => String(i + 1));

interface CableData {
    area: number;
    ratings: { [key: string]: number };
    dimensions: any;
    "Cable Data Reference": {
        "Current Carrying Capacity": string;
        "Datasheet Reference": string;
    }
}

const cableDataMap: { [key: string]: CableData[] } = {
    "Multi-Core Armoured": multicoreArmouredData,
    "Single Core Armoured (Flat)": singlecoreArmouredData,
    "Single Core Armoured (Trefoil)": singlecoreArmouredData,
    "FP600": fp600Data,
    "FTP120": [], // Placeholder
    "FP400": [], // Placeholder
};


export default function CableCalculator() {
  const [selectedVoltageKey, setSelectedVoltageKey] = useState<string>(String(voltageOptions[1].value));
  const [amps, setAmps] = useState<number>(100);
  const [cableType, setCableType] = useState<string>(cableTypes[0]);
  const [grouping, setGrouping] = useState<string>("1");
  const [parallel, setParallel] = useState<string>("1");
  const [installationMethod, setInstallationMethod] = useState<InstallationMethod>("E_F");
  const [isSpaced, setIsSpaced] = useState<boolean>(false);
  
  const maxAmps = 5000;
  
  const selectedVoltageOption = useMemo(() => {
    return voltageOptions.find(option => String(option.value) === selectedVoltageKey) || voltageOptions[1];
  }, [selectedVoltageKey]);
  
  const phase = selectedVoltageOption.phase;
  
  const kwValue = useMemo(() => {
    const powerFactor = 1; // Corrected to 1 as per user feedback
    const { value: voltage } = selectedVoltageOption;
    const sqrt3 = Math.sqrt(3);
    const phaseMultiplier = phase === 'three-phase' ? sqrt3 : 1;
    const kva = (amps * voltage * phaseMultiplier) / 1000;
    return kva * powerFactor;
  }, [amps, selectedVoltageOption, phase]);

  const handleAmpsChange = (value: number) => {
    const clampedValue = Math.max(0, Math.min(value, maxAmps));
    setAmps(clampedValue);
  };

  const handleParallelChange = (value: string) => {
    const numParallel = parseInt(value, 10);
    const numGrouping = parseInt(grouping, 10);
    setParallel(value);
    if (numGrouping < numParallel) {
        setGrouping(value);
    }
  };

  useEffect(() => {
    const numParallel = parseInt(parallel, 10);
    const numGrouping = parseInt(grouping, 10);
    if (numGrouping < numParallel) {
        setGrouping(parallel);
    }
  }, [grouping, parallel]);
  
  const calculationResult = useMemo(() => {
    const numGrouping = parseInt(grouping, 10);
    const numParallel = parseInt(parallel, 10);

    const applyGroupingFactor = !isSpaced;
    
    const groupingFactor = applyGroupingFactor 
        ? (groupingFactorsData.find(f => f.cables_in_group === numGrouping)?.grouping_factor_Cg ?? 1) 
        : 1;

    if (numGrouping === 0 || numParallel === 0 || groupingFactor === 0) {
      return null;
    }

    const requiredRating = amps / (groupingFactor * numParallel);

    const selectedCableData = cableDataMap[cableType];
    if (!selectedCableData || selectedCableData.length === 0) {
        return null;
    }

    let suitableCable: CableData | undefined;
    let ratingKey = '';

    if (cableType.includes("Single Core Armoured")) {
        if (installationMethod === 'D') {
            ratingKey = 'D_SINGLES_DUCTED';
        } else { // Method F
            if (phase === 'single-phase') { // 2 cables
                ratingKey = 'F_2_CABLES';
            } else { // 3 cables
                if (cableType === "Single Core Armoured (Flat)") {
                    ratingKey = 'F_3_CABLES_FLAT';
                } else { // Trefoil
                    ratingKey = 'F_3_CABLES_TREFOIL';
                }
            }
        }
        suitableCable = selectedCableData.find(cable => (cable.ratings[ratingKey] ?? 0) >= requiredRating);
    } else { // Multi-Core and FP600
        const methodPrefix = installationMethod === 'E_F' ? 'E' : 'D';
        ratingKey = `${methodPrefix}_${phase === 'three-phase' ? '3' : '1'}_PH`;
        suitableCable = selectedCableData.find(cable => (cable.ratings[ratingKey] ?? 0) >= requiredRating);
    }

    if (!suitableCable) {
        return {
            cableSize: "No suitable cable found",
            cableData: null
        };
    }
    
    const cableDataReference = suitableCable["Cable Data Reference"];

    // For single core cables, dimensions aren't in an array
    if (cableType.includes("Single Core Armoured")) {
        const diameter = suitableCable.dimensions.overall_diameter_mm;
        const weight = suitableCable.dimensions.weight_kg_km;
        return {
            cableSize: `${suitableCable.area}mm²`,
            cableData: {
                name: cableType,
                area: `${suitableCable.area}mm²`,
                maxCurrent: `${suitableCable.ratings[ratingKey]} A`,
                currentCapacityRef: cableDataReference?.["Current Carrying Capacity"],
                datasheetRef: cableDataReference?.["Datasheet Reference"],
                diameter: `${diameter} mm`,
                weightPerMeter: `${(weight / 1000).toFixed(2)} kg/m`,
                minBendingRadius: `${(diameter * 8).toFixed(1)} mm`,
                recBendingRadius: `${(diameter * 10).toFixed(1)} mm`,
            }
        }
    }


    const numCores = phase === 'three-phase' ? 4 : 3;
    const dimensionData = suitableCable.dimensions.find((d: any) => d.cores === numCores) ?? suitableCable.dimensions[0];
    const diameter = dimensionData.overall_diameter_mm;
    const weight = dimensionData.weight_kg_km;

    return {
        cableSize: `${suitableCable.area}mm²`,
        cableData: {
            name: cableType,
            area: `${suitableCable.area}mm²`,
            maxCurrent: `${suitableCable.ratings[ratingKey]} A`,
            currentCapacityRef: cableDataReference?.["Current Carrying Capacity"],
            datasheetRef: cableDataReference?.["Datasheet Reference"],
            diameter: `${diameter} mm`,
            weightPerMeter: `${(weight / 1000).toFixed(2)} kg/m`,
            minBendingRadius: `${(diameter * 8).toFixed(1)} mm`,
            recBendingRadius: `${(diameter * 10).toFixed(1)} mm`,
        }
    }

  }, [amps, phase, cableType, grouping, parallel, installationMethod, isSpaced]);


  return (
    <div className="w-full max-w-md space-y-4">
        <Card className="shadow-2xl shadow-primary/10 border-border/50">
        <CardContent className="pt-6">
            <div className="space-y-6">
            
             <div className="space-y-3">
                <Label htmlFor="voltage" className="flex items-center gap-2 text-base">
                  <Bolt className="h-5 w-5 text-muted-foreground" />
                  Voltage
                </Label>
                <Select onValueChange={setSelectedVoltageKey} value={selectedVoltageKey}>
                    <SelectTrigger id="voltage" className="h-12 text-lg font-semibold">
                        <SelectValue placeholder="Select voltage" />
                    </SelectTrigger>
                    <SelectContent>
                        {voltageOptions.map((option) => (
                            <SelectItem key={option.value} value={String(option.value)}>
                                {option.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
             </div>

            <div className="space-y-3">
                <div className="flex justify-between items-center">
                    <Label htmlFor="amps-input" className="flex items-center gap-2 text-base">
                        <Waves className="h-5 w-5 text-muted-foreground" />
                        Load Current
                    </Label>
                </div>
                <div className="flex items-center gap-4">
                  <div className="relative w-1/2">
                      <Input
                          id="amps-input"
                          type="number"
                          value={amps || ''}
                          onChange={(e) => handleAmpsChange(Number(e.target.value))}
                          className="h-12 pr-16 text-lg font-bold text-right"
                          min="0"
                          max={maxAmps}
                      />
                      <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-muted-foreground">Amps</span>
                  </div>
                   <div className="w-1/2 rounded-md border border-input bg-background/50 h-12 flex items-center justify-end px-4 relative">
                        <span className="text-lg font-bold truncate">{kwValue.toFixed(1)}</span>
                        <span className="text-muted-foreground ml-2">kW</span>
                    </div>
                </div>

                <Slider
                value={[amps]}
                onValueChange={(value) => handleAmpsChange(value[0])}
                max={maxAmps}
                step={10}
                />
            </div>

            <div className="space-y-3">
                <Label htmlFor="cable-type" className="flex items-center gap-2 text-base">
                    <Cable className="h-5 w-5 text-muted-foreground" />
                    Cable Type
                </Label>
                <Select onValueChange={setCableType} value={cableType}>
                    <SelectTrigger id="cable-type" className="h-12 text-base">
                        <SelectValue placeholder="Select cable type" />
                    </SelectTrigger>
                    <SelectContent>
                        {cableTypes.map((type) => (
                            <SelectItem key={type} value={type} disabled={!cableDataMap[type] || cableDataMap[type].length === 0}>
                                {type}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                    <Label htmlFor="grouping" className="flex items-center gap-2 text-base">
                        <Layers className="h-5 w-5 text-muted-foreground" />
                        Grouping
                    </Label>
                </div>
                <div className="space-y-3">
                    <Label htmlFor="parallel" className="flex items-center gap-2 text-base">
                        <GitMerge className="h-5 w-5 text-muted-foreground" />
                        Cables in Parallel
                    </Label>
                </div>
                <div className="space-y-3">
                    <Select onValueChange={setGrouping} value={grouping}>
                        <SelectTrigger id="grouping" className="h-12 text-base">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {groupingOptions.map((option) => (
                                <SelectItem key={option} value={option}>
                                    {option}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                 <div className="space-y-3">
                    <Select onValueChange={handleParallelChange} value={parallel}>
                        <SelectTrigger id="parallel" className="h-12 text-base">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {parallelOptions.map((option) => (
                                <SelectItem key={option} value={option}>
                                    {option}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
            
            <div className="space-y-3">
                <Label className="flex items-center gap-2 text-base">
                    <Wrench className="h-5 w-5 text-muted-foreground" />
                    Installation Method
                </Label>
                <RadioGroup
                    value={installationMethod}
                    onValueChange={(value) => setInstallationMethod(value as InstallationMethod)}
                    className="space-y-2 pt-2"
                >
                    <div className="flex items-start space-x-3 pl-4">
                        <RadioGroupItem value="E_F" id="method-e-f" className="mt-1" />
                        <Label htmlFor="method-e-f" className="font-normal leading-snug">
                            Reference Method E/F
                            <p className="text-xs text-muted-foreground">In free air or on perforated cable tray</p>
                        </Label>
                    </div>
                    <div className="flex items-start space-x-3 pl-4">
                        <RadioGroupItem value="D" id="method-d" className="mt-1" />
                        <Label htmlFor="method-d" className="font-normal leading-snug">
                            Reference Method D
                            <p className="text-xs text-muted-foreground">Direct in ground or in ducting</p>
                        </Label>
                    </div>
                </RadioGroup>
                <div className="pl-4 flex items-center space-x-3 pt-2">
                    <Checkbox id="spaced" checked={isSpaced} onCheckedChange={(checked) => setIsSpaced(Boolean(checked))} />
                    <Label htmlFor="spaced" className="font-normal leading-snug">
                        Spaced
                        <p className="text-xs text-muted-foreground">Cables spaced more than 2x diameter</p>
                    </Label>
                </div>
            </div>

            </div>
        </CardContent>
        </Card>
        
        {calculationResult && (
            <>
                <Card className="rounded-lg bg-primary/5 border border-primary/10 transition-all duration-300 animate-in fade-in-50">
                    <CardHeader className="p-4">
                        <CardTitle className="text-base text-muted-foreground flex items-center gap-2">
                             <ShieldCheck className="h-5 w-5 text-primary" />
                             Minimum Cable Size Required
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-0 text-center">
                        <p className="text-4xl font-bold text-primary font-headline tracking-tight">
                            {calculationResult.cableSize}
                        </p>
                    </CardContent>
                </Card>

                {calculationResult.cableData && (
                    <Card className="rounded-lg bg-secondary/30 border border-border/50 transition-all duration-300 animate-in fade-in-50">
                        <CardHeader className="p-4">
                            <CardTitle className="text-base text-muted-foreground flex items-center gap-2">
                                <Database className="h-5 w-5 text-secondary-foreground" />
                                Cable Data
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0 text-sm">
                           <ul className="space-y-2">
                                <li className="flex justify-between"><span>Cable Name:</span> <span className="font-medium text-secondary-foreground">{calculationResult.cableData.name}</span></li>
                                <li className="flex justify-between"><span>Conductor Area:</span> <span className="font-medium text-secondary-foreground">{calculationResult.cableData.area}</span></li>
                                <li className="flex justify-between"><span>Max Current:</span> <span className="font-medium text-secondary-foreground">{calculationResult.cableData.maxCurrent}</span></li>
                                {calculationResult.cableData.currentCapacityRef &&
                                    <li className="flex justify-between items-center">
                                        <span className="flex items-center gap-1.5"><FileText className="h-4 w-4 text-muted-foreground"/>Ref Table:</span> 
                                        <span className="font-medium text-secondary-foreground">{calculationResult.cableData.currentCapacityRef}</span>
                                    </li>
                                }
                                {calculationResult.cableData.datasheetRef &&
                                    <li className="flex justify-between items-center">
                                        <span className="flex items-center gap-1.5"><LinkIcon className="h-4 w-4 text-muted-foreground"/>Datasheet:</span> 
                                        <Link href={calculationResult.cableData.datasheetRef} target="_blank" className="font-medium text-primary hover:underline">
                                            View Datasheet
                                        </Link>
                                    </li>
                                }
                                <li className="flex justify-between"><span>Overall Diameter:</span> <span className="font-medium text-secondary-foreground">{calculationResult.cableData.diameter}</span></li>
                                <li className="flex justify-between"><span>Weight:</span> <span className="font-medium text-secondary-foreground">{calculationResult.cableData.weightPerMeter}</span></li>
                                <li className="flex justify-between"><span>Min Bending Radius (8x):</span> <span className="font-medium text-secondary-foreground">{calculationResult.cableData.minBendingRadius}</span></li>
                                <li className="flex justify-between"><span>Rec. Bending Radius (10x):</span> <span className="font-medium text-secondary-foreground">{calculationResult.cableData.recBendingRadius}</span></li>
                           </ul>
                        </CardContent>
                    </Card>
                )}
            </>
        )}

    </div>
  );
}

    