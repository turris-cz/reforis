/*
 * Copyright (C) 2026 CZ.NIC z.s.p.o. (https://www.nic.cz/)
 *
 * This is free software, licensed under the GNU General Public License v3.
 * See /LICENSE for more information.
 */

import React from "react";

import { PasswordInput } from "foris";
import PropTypes from "prop-types";

CurrentRootPasswordInput.propTypes = {
    value: PropTypes.string.isRequired,
    setFormValue: PropTypes.func.isRequired,
    disabled: PropTypes.bool,
};

export default function CurrentRootPasswordInput({
    value,
    setFormValue,
    disabled,
}) {
    return (
        <PasswordInput
            withEye
            label={_("Current advanced administration password")}
            value={value}
            onChange={setFormValue((newValue) => ({
                currentRootPassword: { $set: newValue },
            }))}
            disabled={disabled}
        />
    );
}
