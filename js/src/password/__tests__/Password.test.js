/*
 * Copyright (C) 2019-2021 CZ.NIC z.s.p.o. (http://www.nic.cz/)
 *
 * This is free software, licensed under the GNU General Public License v3.
 * See /LICENSE for more information.
 */

import React from "react";

import {
    fireEvent,
    getByLabelText,
    getAllByLabelText,
    getByText,
    getAllByText,
    queryByLabelText,
    render,
    wait,
} from "foris/testUtils/customTestRender";
import mockAxios from "jest-mock-axios";
import { ALERT_TYPES } from "foris";
import { mockJSONError } from "foris/testUtils/network";
import { mockSetAlert } from "foris/testUtils/alertContextMock";

import { CustomizationProvider } from "../../context/customizationContext";
import Password from "../Password";

describe("<Password/>", () => {
    let passwordContainer;

    beforeEach(async () => {
        const { container } = render(
            <CustomizationProvider value={false}>
                <Password />
            </CustomizationProvider>
        );
        mockAxios.mockResponse({ data: { password_set: true } });
        await wait(() =>
            getByText(container, "Advanced Administration Password")
        );

        passwordContainer = container;
    });

    it("should handle error", async () => {
        const { container } = render(<Password />);
        mockJSONError();

        await wait(() =>
            getByText(container, "An error occurred while fetching data.")
        );
    });

    it("Snapshot", () => {
        expect(passwordContainer).toMatchSnapshot();
    });

    it("Snapshot: same password for root", () => {
        fireEvent.click(
            getByText(
                passwordContainer,
                "Use the same password for advanced administration (root)"
            )
        );
        expect(passwordContainer).toMatchSnapshot();
    });

    it("Snapshot: wrong password confirmation", () => {
        fireEvent.focus(
            getAllByLabelText(passwordContainer, "New password")[0]
        );
        fireEvent.change(
            getAllByLabelText(passwordContainer, "New password")[0],
            {
                target: { value: "testing1" },
            }
        );
        fireEvent.focus(
            getAllByLabelText(passwordContainer, "Confirm new password")[0]
        );
        fireEvent.change(
            getAllByLabelText(passwordContainer, "Confirm new password")[0],
            { target: { value: "testingg1" } }
        );
        expect(passwordContainer).toMatchSnapshot();
    });

    it("Snapshot: wrong root password confirmation", () => {
        fireEvent.focus(
            getAllByLabelText(passwordContainer, "New password")[1]
        );
        fireEvent.change(
            getAllByLabelText(passwordContainer, "New password")[1],
            {
                target: { value: "testing2" },
            }
        );
        fireEvent.focus(
            getAllByLabelText(passwordContainer, "Confirm new password")[1]
        );
        fireEvent.change(
            getAllByLabelText(passwordContainer, "Confirm new password")[1],
            { target: { value: "testingg2" } }
        );
        expect(passwordContainer).toMatchSnapshot();
    });

    describe("should notify user", () => {
        beforeEach(() => {
            // Fill form data
            fireEvent.change(
                getByLabelText(passwordContainer, "Current password"),
                { target: { value: "foobar11" } }
            );
            fireEvent.change(
                getAllByLabelText(passwordContainer, "New password")[0],
                { target: { value: "foobar11" } }
            );
            fireEvent.change(
                getAllByLabelText(passwordContainer, "Confirm new password")[0],
                { target: { value: "foobar11" } }
            );

            // Save form
            fireEvent.click(getAllByText(passwordContainer, "Save")[0]);
            expect(mockAxios.post).toBeCalledWith(
                "/reforis/api/password",
                {
                    foris_current_password: "foobar11",
                    foris_password: "foobar11",
                },
                expect.anything()
            );
        });

        it("on success", async () => {
            mockAxios.mockResponse({ data: { foo: "bar" } });
            await wait(() =>
                expect(mockSetAlert).toBeCalledWith(
                    "Your password was set successfully.",
                    ALERT_TYPES.SUCCESS
                )
            );
        });

        it("on error", async () => {
            const errorMessage = "Something went wrong";
            mockJSONError(errorMessage);
            await wait(() => expect(mockSetAlert).toBeCalledWith(errorMessage));
        });
    });
});

describe("Customized <Password/>", () => {
    let passwordContainer;

    beforeEach(async () => {
        const { container } = render(
            <CustomizationProvider value={true}>
                <Password />
            </CustomizationProvider>
        );
        mockAxios.mockResponse({ data: { password_set: true } });

        await wait(() => getByText(container, "Password Settings"));

        passwordContainer = container;
    });

    it("should handle error", async () => {
        const { container } = render(<Password />);
        mockJSONError();

        await wait(() =>
            getByText(container, "An error occurred while fetching data.")
        );
    });

    it("Snapshot", () => {
        expect(passwordContainer).toMatchSnapshot();
    });

    describe("should notify user", () => {
        beforeEach(() => {
            // Fill form data
            fireEvent.change(
                getByLabelText(passwordContainer, "Current password"),
                { target: { value: "foobar22" } }
            );
            fireEvent.change(
                getByLabelText(passwordContainer, "New password"),
                { target: { value: "foobar22" } }
            );
            fireEvent.change(
                getByLabelText(passwordContainer, "Confirm new password"),
                { target: { value: "foobar22" } }
            );

            // Save form
            fireEvent.click(getAllByText(passwordContainer, "Save")[0]);
            expect(mockAxios.post).toBeCalledWith(
                "/reforis/api/password",
                {
                    foris_current_password: "foobar22",
                    foris_password: "foobar22",
                    root_password: "foobar22",
                },
                expect.anything()
            );
        });

        it("on success", async () => {
            mockAxios.mockResponse({ data: { foo: "bar" } });
            await wait(() =>
                expect(mockSetAlert).toBeCalledWith(
                    "Your password was set successfully.",
                    ALERT_TYPES.SUCCESS
                )
            );
        });

        it("on error", async () => {
            const errorMessage = "Something went wrong";
            mockJSONError(errorMessage);
            await wait(() => expect(mockSetAlert).toBeCalledWith(errorMessage));
        });
    });
});

describe("<Password/> with root password set", () => {
    const LABEL = "Current advanced administration password";
    let container;

    const change = (element, value) =>
        fireEvent.change(element, { target: { value } });

    beforeEach(async () => {
        ({ container } = render(
            <CustomizationProvider value={false}>
                <Password />
            </CustomizationProvider>
        ));
        mockAxios.mockResponse({
            data: { password_set: true, root_password_set: true },
        });
        await wait(() => getByLabelText(container, LABEL));
        change(getByLabelText(container, "Current password"), "foobar11");
    });

    it("should send current root password with the new one", () => {
        change(getByLabelText(container, LABEL), "oldroot1");
        change(getAllByLabelText(container, "New password")[1], "newroot1");
        change(
            getAllByLabelText(container, "Confirm new password")[1],
            "newroot1"
        );
        fireEvent.click(getAllByText(container, "Save")[1]);
        expect(mockAxios.post).toBeCalledWith(
            "/reforis/api/password",
            {
                foris_current_password: "foobar11",
                root_current_password: "oldroot1",
                root_password: "newroot1",
            },
            expect.anything()
        );
    });

    it("should send current root password with the same one for root", () => {
        fireEvent.click(
            getByText(
                container,
                "Use the same password for advanced administration (root)"
            )
        );
        change(getByLabelText(container, LABEL), "oldroot1");
        change(getByLabelText(container, "New password"), "foobar22");
        change(getByLabelText(container, "Confirm new password"), "foobar22");
        fireEvent.click(getByText(container, "Save"));
        expect(mockAxios.post).toBeCalledWith(
            "/reforis/api/password",
            {
                foris_current_password: "foobar11",
                foris_password: "foobar22",
                root_current_password: "oldroot1",
                root_password: "foobar22",
            },
            expect.anything()
        );
    });
});

describe("<Password/> with root password set for the first time", () => {
    it("should ask for the current one next time", async () => {
        const LABEL = "Current advanced administration password";
        const { container } = render(
            <CustomizationProvider value={false}>
                <Password />
            </CustomizationProvider>
        );
        mockAxios.mockResponse({
            data: { password_set: true, root_password_set: false },
        });
        await wait(() =>
            getByText(container, "Advanced Administration Password")
        );
        expect(queryByLabelText(container, LABEL)).toBeNull();

        fireEvent.change(getAllByLabelText(container, "New password")[1], {
            target: { value: "newroot1" },
        });
        fireEvent.change(
            getAllByLabelText(container, "Confirm new password")[1],
            { target: { value: "newroot1" } }
        );
        fireEvent.click(getAllByText(container, "Save")[1]);
        mockAxios.mockResponse({ data: { root_password: { result: true } } });
        await wait(() => expect(mockAxios.get).toBeCalledTimes(2));
        mockAxios.mockResponse({
            data: { password_set: true, root_password_set: true },
        });
        await wait(() => getByLabelText(container, LABEL));
    });
});
